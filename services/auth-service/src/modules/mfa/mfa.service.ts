import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as speakeasy from 'speakeasy';
import * as qrcode from 'qrcode';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../../database/database.service';
import { RedisService } from '../../redis/redis.service';
import { AuthService } from '../auth/auth.service';
import type { DeviceInfo } from '../auth/types/auth.types';

@Injectable()
export class MfaService {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {}

  async setupMfa(userId: string): Promise<{ secret: string; qrCodeDataUrl: string; backupCodes: string[] }> {
    const user = await this.db.query<{ email: string; first_name: string }>(
      'SELECT email, first_name FROM users WHERE id = $1',
      [userId],
    );
    if (!user.rows[0]) throw new UnauthorizedException();

    const secret = speakeasy.generateSecret({
      name: `PUSHAPKA (${user.rows[0].email ?? user.rows[0].first_name})`,
      length: 32,
    });

    const qrCodeDataUrl = await qrcode.toDataURL(secret.otpauth_url!);
    const backupCodes = this.generateBackupCodes();

    const backupHashPromises = backupCodes.map((code) => bcrypt.hash(code, 10));
    const backupHashes = await Promise.all(backupHashPromises);

    await this.redis.setex(
      `mfa_setup:${userId}`,
      600,
      JSON.stringify({ secret: secret.base32, backupHashes }),
    );

    return {
      secret: secret.base32!,
      qrCodeDataUrl,
      backupCodes,
    };
  }

  async enableMfa(userId: string, totpCode: string): Promise<{ success: boolean; message: string }> {
    const setupData = await this.redis.get(`mfa_setup:${userId}`);
    if (!setupData) throw new BadRequestException('MFA setup session expired. Start setup again.');

    const { secret, backupHashes } = JSON.parse(setupData);

    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: totpCode,
      window: 2,
    });

    if (!verified) throw new BadRequestException('Invalid TOTP code');

    await this.db.query(
      `UPDATE users SET mfa_enabled = true, mfa_secret = $1, metadata = metadata || $2::jsonb WHERE id = $3`,
      [secret, JSON.stringify({ mfaBackupHashes: backupHashes }), userId],
    );

    await this.redis.del(`mfa_setup:${userId}`);

    return { success: true, message: 'MFA enabled successfully' };
  }

  async disableMfa(userId: string, totpCode: string, password: string): Promise<{ success: boolean }> {
    const user = await this.db.query<{ mfa_secret: string; password_hash: string }>(
      'SELECT mfa_secret, password_hash FROM users WHERE id = $1',
      [userId],
    );
    if (!user.rows[0]) throw new UnauthorizedException();

    const passwordValid = await bcrypt.compare(password, user.rows[0].password_hash);
    if (!passwordValid) throw new BadRequestException('Invalid password');

    const verified = speakeasy.totp.verify({
      secret: user.rows[0].mfa_secret,
      encoding: 'base32',
      token: totpCode,
      window: 2,
    });

    if (!verified) throw new BadRequestException('Invalid TOTP code');

    await this.db.query('UPDATE users SET mfa_enabled = false, mfa_secret = NULL WHERE id = $1', [userId]);

    return { success: true };
  }

  async verifyAndIssueTokens(mfaToken: string, totpCode: string, deviceInfo: DeviceInfo): Promise<any> {
    const userId = await this.redis.get(`mfa:${mfaToken}`);
    if (!userId) throw new UnauthorizedException('MFA token expired or invalid');

    const user = await this.db.query<{ mfa_secret: string; metadata: any }>(
      'SELECT mfa_secret, metadata FROM users WHERE id = $1',
      [userId],
    );
    if (!user.rows[0]) throw new UnauthorizedException();

    const { mfa_secret, metadata } = user.rows[0];

    const totpVerified = speakeasy.totp.verify({
      secret: mfa_secret,
      encoding: 'base32',
      token: totpCode,
      window: 2,
    });

    if (!totpVerified) {
      if (metadata?.mfaBackupHashes) {
        const backupHashes: string[] = metadata.mfaBackupHashes;
        let backupValid = false;
        let usedIndex = -1;

        for (let i = 0; i < backupHashes.length; i++) {
          if (await bcrypt.compare(totpCode, backupHashes[i])) {
            backupValid = true;
            usedIndex = i;
            break;
          }
        }

        if (backupValid) {
          backupHashes.splice(usedIndex, 1);
          await this.db.query(
            `UPDATE users SET metadata = metadata || $1::jsonb WHERE id = $2`,
            [JSON.stringify({ mfaBackupHashes: backupHashes }), userId],
          );
        } else {
          throw new UnauthorizedException('Invalid TOTP or backup code');
        }
      } else {
        throw new UnauthorizedException('Invalid TOTP code');
      }
    }

    await this.redis.del(`mfa:${mfaToken}`);

    const freshUser = await this.db.query(
      'SELECT * FROM users WHERE id = $1',
      [userId],
    );

    return { authenticated: true, userId };
  }

  private generateBackupCodes(): string[] {
    return Array.from({ length: 10 }, () => {
      const bytes = require('crypto').randomBytes(5);
      return bytes.toString('hex').toUpperCase();
    });
  }
}

