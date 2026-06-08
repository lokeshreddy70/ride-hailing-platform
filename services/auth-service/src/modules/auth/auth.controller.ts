import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  UseGuards,
  Request,
  Ip,
  Headers,
  Version,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiHeader } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { OtpService } from '../otp/otp.service';
import { MfaService } from '../mfa/mfa.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import {
  RegisterDto,
  VerifyOtpDto,
  LoginWithPasswordDto,
  LoginWithOtpDto,
  SendOtpDto,
  RefreshTokenDto,
  LogoutDto,
  SocialAuthDto,
  MfaVerifyDto,
} from './dto/auth.dto';
import type { DeviceInfo } from './types/auth.types';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly otpService: OtpService,
    private readonly mfaService: MfaService,
  ) {}

  private extractDeviceInfo(req: any, ip: string, headers: Record<string, string>): DeviceInfo {
    return {
      ip: (req.headers['x-forwarded-for'] as string)?.split(',')[0] ?? ip,
      userAgent: headers['user-agent'] ?? '',
      deviceId: headers['x-device-id'] ?? '',
      clientVersion: headers['x-client-version'] ?? '',
      platform: headers['x-platform'] ?? '',
      requestId: headers['x-request-id'] ?? '',
    };
  }

  @Post('register')
  @Version('1')
  @Throttle({ auth: { limit: 5, ttl: 300000 } })
  @ApiOperation({ summary: 'Register new user — initiates OTP verification' })
  @ApiResponse({ status: 201, description: 'Registration initiated' })
  @ApiResponse({ status: 409, description: 'Phone number already registered' })
  @ApiHeader({ name: 'x-device-id', required: true })
  async register(
    @Body() dto: RegisterDto,
    @Request() req: any,
    @Ip() ip: string,
    @Headers() headers: Record<string, string>,
  ) {
    const deviceInfo = this.extractDeviceInfo(req, ip, headers);
    return this.authService.registerWithPhone(dto, deviceInfo);
  }

  @Post('verify-otp')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ otp: { limit: 5, ttl: 300000 } })
  @ApiOperation({ summary: 'Verify OTP to complete registration or login' })
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Request() req: any,
    @Ip() ip: string,
    @Headers() headers: Record<string, string>,
  ) {
    const deviceInfo = this.extractDeviceInfo(req, ip, headers);
    if (dto.purpose === 'registration') {
      return this.authService.verifyRegistrationOtp(dto.phone, dto.otp, deviceInfo);
    }
    return this.authService.loginWithOtp({ phone: dto.phone, otp: dto.otp }, deviceInfo);
  }

  @Post('send-otp')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ otp: { limit: 3, ttl: 60000 } })
  @ApiOperation({ summary: 'Send OTP to phone number' })
  async sendOtp(@Body() dto: SendOtpDto, @Request() req: any) {
    return this.otpService.initiateOtp(dto.phone, dto.purpose, req.ip);
  }

  @Post('login/password')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ auth: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Login with phone/email + password' })
  async loginPassword(
    @Body() dto: LoginWithPasswordDto,
    @Request() req: any,
    @Ip() ip: string,
    @Headers() headers: Record<string, string>,
  ) {
    const deviceInfo = this.extractDeviceInfo(req, ip, headers);
    return this.authService.loginWithPassword(dto, deviceInfo);
  }

  @Post('login/otp')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ otp: { limit: 3, ttl: 60000 } })
  @ApiOperation({ summary: 'Login with OTP (passwordless)' })
  async loginOtp(
    @Body() dto: LoginWithOtpDto,
    @Request() req: any,
    @Ip() ip: string,
    @Headers() headers: Record<string, string>,
  ) {
    const deviceInfo = this.extractDeviceInfo(req, ip, headers);
    return this.authService.loginWithOtp(dto, deviceInfo);
  }

  @Post('login/social')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Social authentication (Google, Apple)' })
  async socialLogin(
    @Body() dto: SocialAuthDto,
    @Request() req: any,
    @Ip() ip: string,
    @Headers() headers: Record<string, string>,
  ) {
    const deviceInfo = this.extractDeviceInfo(req, ip, headers);
    return this.authService.socialAuth(dto, deviceInfo);
  }

  @Post('token/refresh')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ global: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Request() req: any,
    @Ip() ip: string,
    @Headers() headers: Record<string, string>,
  ) {
    const deviceInfo = this.extractDeviceInfo(req, ip, headers);
    return this.authService.refreshTokens(dto, deviceInfo);
  }

  @Post('logout')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout — revoke session(s)' })
  async logout(@Body() dto: LogoutDto, @Request() req: any) {
    return this.authService.logout(dto, req.user.sub);
  }

  @Post('mfa/verify')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ auth: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Complete MFA verification after password login' })
  async verifyMfa(
    @Body() dto: MfaVerifyDto,
    @Request() req: any,
    @Ip() ip: string,
    @Headers() headers: Record<string, string>,
  ) {
    const deviceInfo = this.extractDeviceInfo(req, ip, headers);
    return this.mfaService.verifyAndIssueTokens(dto.mfaToken, dto.totpCode, deviceInfo);
  }

  @Get('mfa/setup')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get TOTP setup QR code for MFA enrollment' })
  async getMfaSetup(@Request() req: any) {
    return this.mfaService.setupMfa(req.user.sub);
  }

  @Post('mfa/enable')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Enable MFA after confirming TOTP code' })
  async enableMfa(@Body() dto: { totpCode: string }, @Request() req: any) {
    return this.mfaService.enableMfa(req.user.sub, dto.totpCode);
  }

  @Post('mfa/disable')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Disable MFA' })
  async disableMfa(@Body() dto: { totpCode: string; password: string }, @Request() req: any) {
    return this.mfaService.disableMfa(req.user.sub, dto.totpCode, dto.password);
  }

  @Get('me')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  async getCurrentUser(@Request() req: any) {
    return { user: req.user };
  }
}
