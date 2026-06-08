import { Injectable, BadRequestException, TooManyRequestsException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../redis/redis.service';
import { DatabaseService } from '../../database/database.service';
import { SmsService } from './sms.service';
import * as crypto from 'crypto';

interface OtpRecord {
  userId: string;
  purpose: string;
  hash: string;
  attempts: number;
  expiresAt: number;
}

@Injectable()
export class OtpService {
  private readonly OTP_TTL = 300;
  private readonly MAX_ATTEMPTS = 5;
  private readonly OTP_LENGTH = 6;

  constructor(
    private readonly redis: RedisService,
    private readonly db: DatabaseService,
    private readonly sms: SmsService,
    private readonly config: ConfigService,
  ) {}

  async initiateOtp(phone: string, purpose: string, ip: string): Promise<{ message: string; expiresIn: number }> {
    await this.checkRateLimit(phone, purpose, ip);

    const user = await this.db.query<{ id: string; status: string }>(
      `SELECT id, status FROM users WHERE phone = $1 AND deleted_at IS NULL LIMIT 1`,
      [phone],
    );

    let userId: string;
    if (user.rows.length === 0) {
      if (purpose !== 'registration') {
        throw new BadRequestException('Phone number not registered');
      }
      userId = 'pending';
    } else {
      const u = user.rows[0];
      if (u.status === 'banned') throw new BadRequestException('Account banned');
      userId = u.id;
    }

    await this.sendOtp(phone, purpose, userId);
    return { message: 'OTP sent successfully', expiresIn: this.OTP_TTL };
  }

  async sendOtp(phone: string, purpose: string, userId: string): Promise<void> {
    const otp = this.generateOtp();
    const hash = this.hashOtp(otp, phone);
    const expiresAt = Date.now() + this.OTP_TTL * 1000;

    const record: OtpRecord = { userId, purpose, hash, attempts: 0, expiresAt };
    await this.redis.setex(`otp:${phone}:${purpose}`, this.OTP_TTL, JSON.stringify(record));

    const isDev = this.config.get('NODE_ENV') !== 'production';
    if (isDev) {
      console.log(`[DEV] OTP for ${phone} (${purpose}): ${otp}`);
    } else {
      await this.sms.send(phone, this.buildOtpMessage(otp, purpose));
    }
  }

  async verifyOtp(phone: string, code: string, purpose: string): Promise<string | null> {
    const key = `otp:${phone}:${purpose}`;
    const raw = await this.redis.get(key);

    if (!raw) return null;

    const record: OtpRecord = JSON.parse(raw);

    if (Date.now() > record.expiresAt) {
      await this.redis.del(key);
      return null;
    }

    if (record.attempts >= this.MAX_ATTEMPTS) {
      await this.redis.del(key);
      throw new TooManyRequestsException('Too many OTP attempts. Request a new OTP.');
    }

    const hash = this.hashOtp(code, phone);
    if (!crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(record.hash))) {
      record.attempts += 1;
      await this.redis.setex(key, Math.floor((record.expiresAt - Date.now()) / 1000), JSON.stringify(record));
      return null;
    }

    await this.redis.del(key);
    return record.userId;
  }

  private generateOtp(): string {
    const buffer = crypto.randomBytes(4);
    const num = buffer.readUInt32BE(0) % Math.pow(10, this.OTP_LENGTH);
    return num.toString().padStart(this.OTP_LENGTH, '0');
  }

  private hashOtp(otp: string, phone: string): string {
    const secret = this.config.get<string>('OTP_SECRET', 'PUSHAPKA-otp-secret');
    return crypto.createHmac('sha256', secret).update(`${otp}:${phone}`).digest('hex');
  }

  private async checkRateLimit(phone: string, purpose: string, ip: string): Promise<void> {
    const phoneKey = `otp_rate:phone:${phone}:${purpose}`;
    const ipKey = `otp_rate:ip:${ip}`;

    const [phoneCount, ipCount] = await Promise.all([
      this.redis.get(phoneKey),
      this.redis.get(ipKey),
    ]);

    if (phoneCount && parseInt(phoneCount) >= 5) {
      throw new TooManyRequestsException('OTP rate limit exceeded for this phone. Try again in 15 minutes.');
    }
    if (ipCount && parseInt(ipCount) >= 20) {
      throw new TooManyRequestsException('Too many OTP requests from this network.');
    }

    await Promise.all([
      this.redis.incr(phoneKey).then(() => this.redis.expire(phoneKey, 900)),
      this.redis.incr(ipKey).then(() => this.redis.expire(ipKey, 900)),
    ]);
  }

  private buildOtpMessage(otp: string, purpose: string): string {
    const purposeMap: Record<string, string> = {
      registration: 'complete your PUSHAPKA registration',
      login: 'log in to PUSHAPKA',
      password_reset: 'reset your PUSHAPKA password',
    };
    return `${otp} is your OTP to ${purposeMap[purpose] ?? 'authenticate'}. Valid for 5 minutes. Do not share with anyone. - PUSHAPKA`;
  }
}

