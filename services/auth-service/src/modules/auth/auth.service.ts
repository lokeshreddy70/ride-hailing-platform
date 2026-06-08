import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { DatabaseService } from '../../database/database.service';
import { RedisService } from '../../redis/redis.service';
import { KafkaProducerService } from '../../kafka/kafka-producer.service';
import { OtpService } from '../otp/otp.service';
import { DeviceSecurityService } from './device-security.service';
import { AuditService } from './audit.service';
import {
  RegisterDto,
  LoginWithPasswordDto,
  LoginWithOtpDto,
  RefreshTokenDto,
  LogoutDto,
  SocialAuthDto,
} from './dto/auth.dto';
import type { TokenPair, AuthenticatedUser, DeviceInfo } from './types/auth.types';

@Injectable()
export class AuthService {
  private readonly ACCESS_TOKEN_TTL = '15m';
  private readonly REFRESH_TOKEN_TTL = '30d';
  private readonly BCRYPT_ROUNDS = 12;
  private readonly MAX_ACTIVE_SESSIONS = 5;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly kafka: KafkaProducerService,
    private readonly otp: OtpService,
    private readonly deviceSecurity: DeviceSecurityService,
    private readonly audit: AuditService,
  ) {}

  async registerWithPhone(dto: RegisterDto, deviceInfo: DeviceInfo): Promise<{ message: string; userId: string }> {
    await this.deviceSecurity.validateDevice(deviceInfo);

    const existing = await this.db.query<{ id: string }>(
      'SELECT id FROM users WHERE phone = $1 AND deleted_at IS NULL LIMIT 1',
      [dto.phone],
    );

    if (existing.rows.length > 0) {
      throw new ConflictException('Phone number already registered');
    }

    const userId = uuidv4();
    const passwordHash = dto.password ? await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS) : null;

    await this.db.transaction(async (client) => {
      await client.query(
        `INSERT INTO users (id, role, status, phone, email, password_hash, first_name, last_name, language)
         VALUES ($1, $2, 'pending', $3, $4, $5, $6, $7, $8)`,
        [userId, dto.role ?? 'customer', dto.phone, dto.email ?? null, passwordHash, dto.firstName, dto.lastName, dto.language ?? 'en'],
      );

      await client.query(
        `INSERT INTO wallets (user_id) VALUES ($1)`,
        [userId],
      );

      await client.query(
        `INSERT INTO trust_profiles (user_id) VALUES ($1)`,
        [userId],
      );
    });

    await this.otp.sendOtp(dto.phone, 'registration', userId);

    await this.kafka.emit('user.registered', {
      userId,
      phone: dto.phone,
      email: dto.email,
      role: dto.role ?? 'customer',
      timestamp: new Date().toISOString(),
    });

    await this.audit.log({ userId, action: 'user.register', resource: 'users', resourceId: userId, deviceInfo });

    return { message: 'Registration initiated. Verify OTP to activate account.', userId };
  }

  async verifyRegistrationOtp(phone: string, otpCode: string, deviceInfo: DeviceInfo): Promise<TokenPair> {
    const userId = await this.otp.verifyOtp(phone, otpCode, 'registration');
    if (!userId) throw new BadRequestException('Invalid or expired OTP');

    await this.db.query(
      `UPDATE users SET status = 'active', phone_verified = true, updated_at = NOW() WHERE id = $1`,
      [userId],
    );

    const user = await this.getUserById(userId);
    const tokens = await this.createTokenPair(user, deviceInfo);

    await this.audit.log({ userId, action: 'user.verified', resource: 'users', resourceId: userId, deviceInfo });

    return tokens;
  }

  async loginWithPassword(dto: LoginWithPasswordDto, deviceInfo: DeviceInfo): Promise<TokenPair | { mfaRequired: boolean; mfaToken: string }> {
    await this.deviceSecurity.validateDevice(deviceInfo);
    await this.checkLoginRateLimit(dto.identifier, deviceInfo.ip);

    const user = await this.db.query<AuthenticatedUser>(
      `SELECT u.*, tp.overall_score, tp.fraud_score
       FROM users u
       LEFT JOIN trust_profiles tp ON tp.user_id = u.id
       WHERE (u.phone = $1 OR u.email = $1)
       AND u.deleted_at IS NULL
       LIMIT 1`,
      [dto.identifier],
    );

    if (user.rows.length === 0) {
      await this.incrementLoginFailure(dto.identifier, deviceInfo.ip);
      throw new UnauthorizedException('Invalid credentials');
    }

    const u = user.rows[0];

    if (u.status === 'banned') throw new ForbiddenException('Account has been banned');
    if (u.status === 'suspended') throw new ForbiddenException('Account is temporarily suspended');
    if (u.status === 'deleted') throw new UnauthorizedException('Account not found');

    if (!u.password_hash) throw new UnauthorizedException('Please use OTP login for this account');

    const passwordValid = await bcrypt.compare(dto.password, u.password_hash);
    if (!passwordValid) {
      await this.incrementLoginFailure(dto.identifier, deviceInfo.ip);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (u.fraud_score > 80) {
      await this.kafka.emit('fraud.high_risk_login', { userId: u.id, deviceInfo });
      throw new ForbiddenException('Account temporarily restricted. Contact support.');
    }

    await this.clearLoginFailures(dto.identifier, deviceInfo.ip);

    if (u.mfa_enabled) {
      const mfaToken = await this.createMfaToken(u.id);
      return { mfaRequired: true, mfaToken };
    }

    return this.createTokenPair(u, deviceInfo);
  }

  async loginWithOtp(dto: LoginWithOtpDto, deviceInfo: DeviceInfo): Promise<TokenPair> {
    await this.deviceSecurity.validateDevice(deviceInfo);

    const userId = await this.otp.verifyOtp(dto.phone, dto.otp, 'login');
    if (!userId) throw new UnauthorizedException('Invalid or expired OTP');

    const user = await this.db.query<AuthenticatedUser>(
      `SELECT u.*, tp.overall_score, tp.fraud_score
       FROM users u
       LEFT JOIN trust_profiles tp ON tp.user_id = u.id
       WHERE u.id = $1 AND u.deleted_at IS NULL`,
      [userId],
    );

    if (user.rows.length === 0) throw new UnauthorizedException('User not found');

    const u = user.rows[0];
    if (u.status === 'banned') throw new ForbiddenException('Account has been banned');
    if (u.status === 'suspended') throw new ForbiddenException('Account is temporarily suspended');

    return this.createTokenPair(u, deviceInfo);
  }

  async refreshTokens(dto: RefreshTokenDto, deviceInfo: DeviceInfo): Promise<TokenPair> {
    const session = await this.db.query<{ user_id: string; device_id: string; token_hash: string; revoked: boolean; expires_at: Date }>(
      `SELECT * FROM user_sessions WHERE refresh_token = $1 LIMIT 1`,
      [dto.refreshToken],
    );

    if (session.rows.length === 0) throw new UnauthorizedException('Invalid refresh token');

    const s = session.rows[0];

    if (s.revoked) {
      await this.revokeAllUserSessions(s.user_id, 'token_reuse_detected');
      throw new UnauthorizedException('Token reuse detected. All sessions revoked.');
    }

    if (new Date() > s.expires_at) throw new UnauthorizedException('Refresh token expired');

    const user = await this.getUserById(s.user_id);
    if (!user || user.status !== 'active') throw new UnauthorizedException('User account inactive');

    await this.db.query('UPDATE user_sessions SET revoked = true, revoked_at = NOW(), revoke_reason = $1 WHERE refresh_token = $2', [
      'rotation',
      dto.refreshToken,
    ]);

    return this.createTokenPair(user, deviceInfo);
  }

  async logout(dto: LogoutDto, userId: string): Promise<void> {
    if (dto.allDevices) {
      await this.revokeAllUserSessions(userId, 'user_logout_all');
    } else {
      await this.db.query(
        'UPDATE user_sessions SET revoked = true, revoked_at = NOW(), revoke_reason = $1 WHERE refresh_token = $2',
        ['user_logout', dto.refreshToken],
      );
    }

    const jti = uuidv4();
    await this.redis.setex(`blocklist:${jti}`, 900, '1');
  }

  async socialAuth(dto: SocialAuthDto, deviceInfo: DeviceInfo): Promise<TokenPair> {
    await this.deviceSecurity.validateDevice(deviceInfo);

    const socialProfile = await this.verifySocialToken(dto.provider, dto.accessToken);

    let user = await this.db.query<AuthenticatedUser>(
      `SELECT u.* FROM users u
       WHERE u.metadata->>'${dto.provider}Id' = $1 AND u.deleted_at IS NULL
       UNION
       SELECT u.* FROM users u WHERE u.email = $2 AND u.deleted_at IS NULL
       LIMIT 1`,
      [socialProfile.id, socialProfile.email],
    );

    let userId: string;

    if (user.rows.length === 0) {
      userId = uuidv4();
      const metadata = { [`${dto.provider}Id`]: socialProfile.id };

      await this.db.transaction(async (client) => {
        await client.query(
          `INSERT INTO users (id, role, status, email, first_name, last_name, avatar_url, email_verified, metadata)
           VALUES ($1, 'customer', 'active', $2, $3, $4, $5, true, $6)`,
          [userId, socialProfile.email, socialProfile.firstName, socialProfile.lastName, socialProfile.avatar, JSON.stringify(metadata)],
        );
        await client.query('INSERT INTO wallets (user_id) VALUES ($1)', [userId]);
        await client.query('INSERT INTO trust_profiles (user_id) VALUES ($1)', [userId]);
      });

      await this.kafka.emit('user.registered', { userId, email: socialProfile.email, provider: dto.provider, timestamp: new Date().toISOString() });
    } else {
      userId = user.rows[0].id;
      await this.db.query(
        `UPDATE users SET metadata = metadata || $1::jsonb, avatar_url = COALESCE($2, avatar_url), updated_at = NOW() WHERE id = $3`,
        [JSON.stringify({ [`${dto.provider}Id`]: socialProfile.id }), socialProfile.avatar, userId],
      );
    }

    const freshUser = await this.getUserById(userId);
    return this.createTokenPair(freshUser!, deviceInfo);
  }

  private async createTokenPair(user: AuthenticatedUser, deviceInfo: DeviceInfo): Promise<TokenPair> {
    const jti = uuidv4();
    const sessionId = uuidv4();

    const accessPayload = {
      sub: user.id,
      jti,
      role: user.role,
      sessionId,
      iat: Math.floor(Date.now() / 1000),
    };

    const accessToken = this.jwt.sign(accessPayload, {
      expiresIn: this.ACCESS_TOKEN_TTL,
      algorithm: 'RS256',
      privateKey: this.config.get<string>('JWT_PRIVATE_KEY'),
    });

    const refreshToken = await this.generateSecureToken();
    const tokenHash = await bcrypt.hash(refreshToken.substring(0, 32), 8);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    await this.manageSessionLimit(user.id);

    await this.db.query(
      `INSERT INTO user_sessions (id, user_id, refresh_token, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [sessionId, user.id, refreshToken, tokenHash, deviceInfo.ip, deviceInfo.userAgent, expiresAt],
    );

    await this.db.query(
      `UPDATE users SET last_login_at = NOW(), last_login_ip = $1, last_login_device = $2 WHERE id = $3`,
      [deviceInfo.ip, deviceInfo.userAgent, user.id],
    );

    await this.redis.setex(
      `session:${sessionId}`,
      86400,
      JSON.stringify({ userId: user.id, role: user.role, jti }),
    );

    await this.kafka.emit('user.login', {
      userId: user.id,
      sessionId,
      deviceInfo,
      timestamp: new Date().toISOString(),
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      tokenType: 'Bearer',
      user: {
        id: user.id,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatar_url,
        status: user.status,
      },
    };
  }

  private async getUserById(userId: string): Promise<AuthenticatedUser> {
    const result = await this.db.query<AuthenticatedUser>(
      'SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL LIMIT 1',
      [userId],
    );
    return result.rows[0];
  }

  private async createMfaToken(userId: string): Promise<string> {
    const token = await this.generateSecureToken();
    await this.redis.setex(`mfa:${token}`, 300, userId);
    return token;
  }

  private async checkLoginRateLimit(identifier: string, ip: string): Promise<void> {
    const key = `login_attempts:${identifier}:${ip}`;
    const attempts = await this.redis.get(key);
    if (attempts && parseInt(attempts) >= 5) {
      throw new ForbiddenException('Too many login attempts. Try again in 15 minutes.');
    }
  }

  private async incrementLoginFailure(identifier: string, ip: string): Promise<void> {
    const key = `login_attempts:${identifier}:${ip}`;
    const current = await this.redis.get(key);
    const count = current ? parseInt(current) + 1 : 1;
    await this.redis.setex(key, 900, count.toString());
  }

  private async clearLoginFailures(identifier: string, ip: string): Promise<void> {
    await this.redis.del(`login_attempts:${identifier}:${ip}`);
  }

  private async manageSessionLimit(userId: string): Promise<void> {
    const sessions = await this.db.query<{ id: string }>(
      `SELECT id FROM user_sessions WHERE user_id = $1 AND revoked = false AND expires_at > NOW()
       ORDER BY created_at ASC`,
      [userId],
    );

    if (sessions.rows.length >= this.MAX_ACTIVE_SESSIONS) {
      const toRevoke = sessions.rows.slice(0, sessions.rows.length - this.MAX_ACTIVE_SESSIONS + 1);
      await this.db.query(
        `UPDATE user_sessions SET revoked = true, revoked_at = NOW(), revoke_reason = 'session_limit_exceeded'
         WHERE id = ANY($1)`,
        [toRevoke.map((s) => s.id)],
      );
    }
  }

  private async revokeAllUserSessions(userId: string, reason: string): Promise<void> {
    await this.db.query(
      `UPDATE user_sessions SET revoked = true, revoked_at = NOW(), revoke_reason = $1 WHERE user_id = $2 AND revoked = false`,
      [reason, userId],
    );

    const pattern = `session:*`;
    const keys = await this.redis.keys(pattern);
    for (const key of keys) {
      const data = await this.redis.get(key);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.userId === userId) await this.redis.del(key);
      }
    }
  }

  private async verifySocialToken(provider: string, token: string): Promise<{ id: string; email: string; firstName: string; lastName: string; avatar: string }> {
    if (provider === 'google') {
      const { data } = await import('axios').then((m) => m.default.get(
        `https://oauth2.googleapis.com/tokeninfo?access_token=${token}`,
      ));
      return {
        id: data.sub,
        email: data.email,
        firstName: data.given_name,
        lastName: data.family_name,
        avatar: data.picture,
      };
    }
    throw new BadRequestException(`Unsupported provider: ${provider}`);
  }

  private generateSecureToken(): Promise<string> {
    return new Promise((resolve, reject) => {
      import('crypto').then(({ randomBytes }) => {
        randomBytes(64, (err, buf) => {
          if (err) reject(err);
          else resolve(buf.toString('hex'));
        });
      });
    });
  }
}
