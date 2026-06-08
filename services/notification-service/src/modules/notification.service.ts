import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import * as admin from 'firebase-admin';
import { DatabaseService } from '../../database/database.service';
import { RedisService } from '../../redis/redis.service';
import { EmailService } from './email.service';
import { SmsService } from './sms.service';
import type { SendNotificationDto, NotificationTemplate } from './types';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly email: EmailService,
    private readonly sms: SmsService,
    @InjectQueue('notifications') private readonly queue: Queue,
  ) {}

  async sendPush(userId: string, data: {
    title: string;
    body: string;
    imageUrl?: string;
    data?: Record<string, string>;
    priority?: 'normal' | 'high';
  }): Promise<void> {
    const devices = await this.db.query<{ fcm_token: string; device_id: string }>(
      `SELECT fcm_token, device_id FROM user_devices
       WHERE user_id = $1 AND fcm_token IS NOT NULL
       ORDER BY last_seen_at DESC`,
      [userId],
    );

    if (!devices.rows.length) return;

    const messages: admin.messaging.TokenMessage[] = devices.rows.map((d) => ({
      notification: { title: data.title, body: data.body, imageUrl: data.imageUrl },
      data: data.data ?? {},
      token: d.fcm_token,
      android: {
        priority: data.priority === 'high' ? 'high' : 'normal',
        notification: { channelId: 'PUSHAPKA-main', priority: 'high', defaultSound: true },
      },
      apns: {
        headers: { 'apns-priority': data.priority === 'high' ? '10' : '5' },
        payload: {
          aps: { alert: { title: data.title, body: data.body }, sound: 'default', badge: 1 },
        },
      },
    }));

    try {
      const response = await admin.messaging().sendEach(messages);
      const failed = response.responses.filter((r) => !r.success);

      if (failed.length > 0) {
        this.logger.warn(`FCM: ${failed.length} messages failed for user ${userId}`);
        await this.cleanupInvalidTokens(userId, failed, devices.rows);
      }

      await this.recordNotification(userId, 'push', data.title, data.body, 'sent', data.data);
    } catch (error) {
      this.logger.error(`FCM send failed for user ${userId}: ${error.message}`);
    }
  }

  async sendSms(phone: string, message: string, userId?: string): Promise<void> {
    try {
      await this.sms.send(phone, message);
      if (userId) {
        await this.recordNotification(userId, 'sms', 'SMS', message, 'sent');
      }
    } catch (error) {
      this.logger.error(`SMS send failed to ${phone}: ${error.message}`);
    }
  }

  async sendEmail(to: string, subject: string, templateId: string, variables: Record<string, any>, userId?: string): Promise<void> {
    try {
      await this.email.send(to, subject, templateId, variables);
      if (userId) {
        await this.recordNotification(userId, 'email', subject, templateId, 'sent');
      }
    } catch (error) {
      this.logger.error(`Email send failed to ${to}: ${error.message}`);
    }
  }

  async sendRideNotification(type: string, rideId: string, userId: string, extraData?: Record<string, string>): Promise<void> {
    const templates: Record<string, { title: string; body: string; priority: 'normal' | 'high' }> = {
      driver_assigned: {
        title: '🚗 Driver Found!',
        body: 'Your driver is on the way. Track in real-time.',
        priority: 'high',
      },
      driver_arrived: {
        title: '📍 Driver Arrived',
        body: 'Your driver is waiting. Show your OTP to start the trip.',
        priority: 'high',
      },
      trip_started: {
        title: '🛣️ Trip Started',
        body: 'Have a safe journey! Your AI safety shield is active.',
        priority: 'normal',
      },
      trip_completed: {
        title: '✅ Trip Completed',
        body: 'Thanks for riding with PUSHAPKA! Rate your experience.',
        priority: 'normal',
      },
      ride_cancelled: {
        title: '❌ Ride Cancelled',
        body: 'Your ride has been cancelled.',
        priority: 'high',
      },
      no_driver_found: {
        title: '😔 No Drivers Available',
        body: 'We couldn\'t find a driver nearby. Please try again.',
        priority: 'high',
      },
    };

    const template = templates[type];
    if (!template) return;

    await this.sendPush(userId, {
      ...template,
      data: { rideId, type, ...extraData },
    });
  }

  async sendDriverRideOffer(driverId: string, rideId: string, offerData: Record<string, any>): Promise<void> {
    await this.sendPush(driverId, {
      title: '🎯 New Ride Request!',
      body: `${offerData.pickup} → ${offerData.dropoff} · ₹${offerData.estimatedFare}`,
      priority: 'high',
      data: {
        type: 'ride_offer',
        rideId,
        ...Object.fromEntries(Object.entries(offerData).map(([k, v]) => [k, String(v)])),
      },
    });
  }

  async sendSafetyAlert(userId: string, alertType: string, rideId: string): Promise<void> {
    await this.sendPush(userId, {
      title: '🚨 Safety Alert',
      body: 'Our AI safety system detected something unusual. Are you safe?',
      priority: 'high',
      data: { type: 'safety_alert', alertType, rideId },
    });
  }

  async sendWalletNotification(userId: string, amount: number, type: 'credit' | 'debit', balance: number): Promise<void> {
    const isCredit = type === 'credit';
    await this.sendPush(userId, {
      title: isCredit ? '💰 Wallet Credited' : '💸 Wallet Debited',
      body: `₹${amount.toFixed(2)} ${isCredit ? 'added to' : 'deducted from'} your PUSHAPKA wallet. Balance: ₹${balance.toFixed(2)}`,
      priority: 'normal',
      data: { type: 'wallet', transactionType: type },
    });
  }

  async broadcastToAllUsers(data: { title: string; body: string; segment?: string }): Promise<void> {
    await this.queue.add('bulk-push', data, { attempts: 3, backoff: { type: 'exponential', delay: 5000 } });
  }

  private async recordNotification(
    userId: string,
    type: string,
    title: string,
    body: string,
    status: string,
    data?: Record<string, any>,
  ): Promise<void> {
    await this.db.query(
      `INSERT INTO notifications (user_id, type, status, title, body, data, sent_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT DO NOTHING`,
      [userId, type, status, title, body, JSON.stringify(data ?? {})],
    ).catch((err) => this.logger.error(`Failed to record notification: ${err.message}`));
  }

  private async cleanupInvalidTokens(userId: string, failed: any[], devices: any[]): Promise<void> {
    const invalidTokens = failed
      .filter((f) => f.error?.code === 'messaging/registration-token-not-registered')
      .map((_, i) => devices[i]?.fcm_token)
      .filter(Boolean);

    if (invalidTokens.length > 0) {
      await this.db.query(
        'UPDATE user_devices SET fcm_token = NULL WHERE user_id = $1 AND fcm_token = ANY($2)',
        [userId, invalidTokens],
      );
    }
  }
}

