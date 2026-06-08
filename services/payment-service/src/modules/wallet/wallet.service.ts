import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseService } from '../../database/database.service';
import { RedisService } from '../../redis/redis.service';
import { KafkaProducerService } from '../../kafka/kafka-producer.service';
import { StripeService } from '../../providers/stripe.service';
import { RazorpayService } from '../../providers/razorpay.service';

interface TopUpDto {
  amount: number;
  paymentMethod: string;
  paymentMethodId?: string;
}

interface TransferDto {
  toUserId: string;
  amount: number;
  description?: string;
}

@Injectable()
export class WalletService {
  private readonly MIN_TOPUP = 100;
  private readonly MAX_TOPUP = 50000;
  private readonly LOCK_TTL = 10;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly kafka: KafkaProducerService,
    private readonly stripe: StripeService,
    private readonly razorpay: RazorpayService,
  ) {}

  async getWallet(userId: string): Promise<any> {
    const wallet = await this.db.query<any>(
      `SELECT w.*, u.first_name, u.last_name
       FROM wallets w JOIN users u ON u.id = w.user_id
       WHERE w.user_id = $1`,
      [userId],
    );

    if (!wallet.rows[0]) throw new NotFoundException('Wallet not found');

    const recentTransactions = await this.db.query(
      `SELECT * FROM transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10`,
      [userId],
    );

    return { ...wallet.rows[0], recentTransactions: recentTransactions.rows };
  }

  async initiateTopUp(userId: string, dto: TopUpDto): Promise<any> {
    if (dto.amount < this.MIN_TOPUP) throw new BadRequestException(`Minimum top-up is ₹${this.MIN_TOPUP}`);
    if (dto.amount > this.MAX_TOPUP) throw new BadRequestException(`Maximum top-up is ₹${this.MAX_TOPUP}`);

    const wallet = await this.db.query<{ id: string; monthly_limit: number }>(
      'SELECT id, monthly_limit FROM wallets WHERE user_id = $1',
      [userId],
    );
    if (!wallet.rows[0]) throw new NotFoundException('Wallet not found');

    const monthlySpend = await this.db.query<{ total: string }>(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM transactions
       WHERE user_id = $1 AND type = 'wallet_topup' AND status = 'completed'
         AND created_at >= date_trunc('month', NOW())`,
      [userId],
    );

    const monthlyTotal = parseFloat(monthlySpend.rows[0].total) + dto.amount;
    if (monthlyTotal > wallet.rows[0].monthly_limit) {
      throw new ForbiddenException('Monthly top-up limit exceeded');
    }

    const idempotencyKey = uuidv4();
    let paymentIntent: any;

    if (dto.paymentMethod === 'card') {
      paymentIntent = await this.stripe.createPaymentIntent({
        amount: Math.round(dto.amount * 100),
        currency: 'inr',
        metadata: { userId, walletId: wallet.rows[0].id, purpose: 'wallet_topup', idempotencyKey },
      });
    } else if (['upi', 'net_banking'].includes(dto.paymentMethod)) {
      paymentIntent = await this.razorpay.createOrder({
        amount: Math.round(dto.amount * 100),
        currency: 'INR',
        notes: { userId, purpose: 'wallet_topup', idempotencyKey },
      });
    } else {
      throw new BadRequestException('Unsupported payment method for top-up');
    }

    const txn = await this.db.query(
      `INSERT INTO transactions (
        id, user_id, wallet_id, type, status, amount, currency,
        payment_method, provider, provider_txn_id, idempotency_key, description
       ) VALUES ($1, $2, $3, 'wallet_topup', 'pending', $4, 'INR', $5, $6, $7, $8, $9)
       RETURNING id`,
      [uuidv4(), userId, wallet.rows[0].id, dto.amount, dto.paymentMethod, dto.paymentMethod === 'card' ? 'stripe' : 'razorpay', paymentIntent.id, idempotencyKey, 'Wallet top-up'],
    );

    return { transactionId: txn.rows[0].id, paymentIntent, idempotencyKey };
  }

  async confirmTopUp(userId: string, transactionId: string, providerConfirmation: any): Promise<any> {
    const lockKey = `wallet_lock:${userId}`;
    const lockAcquired = await this.redis.set(lockKey, '1', 'NX', 'EX', this.LOCK_TTL);
    if (!lockAcquired) throw new ConflictException('Wallet operation in progress. Try again.');

    try {
      const txn = await this.db.query<any>(
        `SELECT t.*, w.balance FROM transactions t
         JOIN wallets w ON w.id = t.wallet_id
         WHERE t.id = $1 AND t.user_id = $2 AND t.type = 'wallet_topup'`,
        [transactionId, userId],
      );

      if (!txn.rows[0]) throw new NotFoundException('Transaction not found');
      if (txn.rows[0].status === 'completed') return { message: 'Already processed', balance: txn.rows[0].balance };

      const verified = await this.verifyProviderPayment(txn.rows[0].provider, txn.rows[0].provider_txn_id, txn.rows[0].amount);
      if (!verified) throw new BadRequestException('Payment verification failed');

      const updated = await this.db.transaction(async (client) => {
        const walletResult = await client.query(
          'UPDATE wallets SET balance = balance + $1, updated_at = NOW() WHERE user_id = $2 RETURNING balance',
          [txn.rows[0].amount, userId],
        );

        await client.query(
          `UPDATE transactions SET
            status = 'completed',
            balance_before = $1,
            balance_after = $2,
            processed_at = NOW(),
            provider_response = $3
           WHERE id = $4`,
          [walletResult.rows[0].balance - txn.rows[0].amount, walletResult.rows[0].balance, JSON.stringify(providerConfirmation), transactionId],
        );

        return walletResult.rows[0].balance;
      });

      await this.kafka.emit('wallet.topped_up', {
        userId,
        amount: txn.rows[0].amount,
        newBalance: updated,
        transactionId,
        timestamp: new Date().toISOString(),
      });

      return { message: 'Wallet credited successfully', newBalance: updated };
    } finally {
      await this.redis.del(lockKey);
    }
  }

  async deductForRide(userId: string, rideId: string, amount: number, idempotencyKey: string): Promise<boolean> {
    const existingTxn = await this.db.query(
      'SELECT id FROM transactions WHERE idempotency_key = $1',
      [idempotencyKey],
    );
    if (existingTxn.rows.length > 0) return true;

    const lockKey = `wallet_lock:${userId}`;
    const lockAcquired = await this.redis.set(lockKey, '1', 'NX', 'EX', this.LOCK_TTL);
    if (!lockAcquired) throw new ConflictException('Wallet busy');

    try {
      const wallet = await this.db.query<{ id: string; balance: number }>(
        'SELECT id, balance FROM wallets WHERE user_id = $1 AND is_active = true',
        [userId],
      );

      if (!wallet.rows[0]) throw new NotFoundException('Wallet not found');
      if (wallet.rows[0].balance < amount) throw new BadRequestException('Insufficient wallet balance');

      await this.db.transaction(async (client) => {
        const updated = await client.query(
          'UPDATE wallets SET balance = balance - $1 WHERE user_id = $2 RETURNING balance',
          [amount, userId],
        );

        await client.query(
          `INSERT INTO transactions (id, user_id, wallet_id, type, status, amount, currency,
            reference_id, reference_type, payment_method, description, balance_before, balance_after,
            idempotency_key, processed_at)
           VALUES ($1, $2, $3, 'ride_payment', 'completed', $4, 'INR', $5, 'ride', 'wallet', 'Ride payment', $6, $7, $8, NOW())`,
          [uuidv4(), userId, wallet.rows[0].id, amount, rideId, wallet.rows[0].balance, updated.rows[0].balance, idempotencyKey],
        );
      });

      return true;
    } finally {
      await this.redis.del(lockKey);
    }
  }

  async refundToWallet(userId: string, amount: number, referenceId: string, reason: string): Promise<void> {
    const wallet = await this.db.query<{ id: string }>('SELECT id FROM wallets WHERE user_id = $1', [userId]);
    if (!wallet.rows[0]) throw new NotFoundException('Wallet not found');

    await this.db.transaction(async (client) => {
      const updated = await client.query(
        'UPDATE wallets SET balance = balance + $1 WHERE user_id = $2 RETURNING balance',
        [amount, userId],
      );

      await client.query(
        `INSERT INTO transactions (id, user_id, wallet_id, type, status, amount, currency,
          reference_id, reference_type, description, balance_after, processed_at)
         VALUES ($1, $2, $3, 'refund', 'completed', $4, 'INR', $5, 'ride', $6, $7, NOW())`,
        [uuidv4(), userId, wallet.rows[0].id, amount, referenceId, reason, updated.rows[0].balance],
      );
    });

    await this.kafka.emit('wallet.refunded', { userId, amount, referenceId, reason, timestamp: new Date().toISOString() });
  }

  async getTransactionHistory(userId: string, page: number, limit: number, type?: string): Promise<any> {
    const offset = (page - 1) * limit;
    const typeFilter = type ? 'AND type = $4' : '';
    const params: any[] = [userId, limit, offset];
    if (type) params.push(type);

    const [txns, count] = await Promise.all([
      this.db.query(
        `SELECT * FROM transactions WHERE user_id = $1 ${typeFilter} ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
        params,
      ),
      this.db.query(`SELECT COUNT(*) FROM transactions WHERE user_id = $1 ${typeFilter}`, type ? [userId, type] : [userId]),
    ]);

    return { transactions: txns.rows, total: parseInt(count.rows[0].count), page };
  }

  private async verifyProviderPayment(provider: string, providerTxnId: string, expectedAmount: number): Promise<boolean> {
    if (provider === 'stripe') {
      const paymentIntent = await this.stripe.retrievePaymentIntent(providerTxnId);
      return paymentIntent.status === 'succeeded' && paymentIntent.amount === Math.round(expectedAmount * 100);
    }
    if (provider === 'razorpay') {
      const payment = await this.razorpay.fetchPayment(providerTxnId);
      return payment.status === 'captured' && payment.amount === Math.round(expectedAmount * 100);
    }
    return false;
  }
}
