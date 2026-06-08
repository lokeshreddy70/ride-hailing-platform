import {
  IsString,
  IsEmail,
  IsOptional,
  IsPhoneNumber,
  MinLength,
  MaxLength,
  IsEnum,
  IsBoolean,
  Length,
  Matches,
  IsNotEmpty,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: '+919876543210' })
  @IsPhoneNumber()
  phone: string;

  @ApiPropertyOptional({ example: 'user@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: 'Arjun' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  firstName: string;

  @ApiProperty({ example: 'Sharma' })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  lastName: string;

  @ApiPropertyOptional({ example: 'SecurePass@123' })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, {
    message: 'Password too weak',
  })
  password?: string;

  @ApiPropertyOptional({ enum: ['customer', 'driver'], default: 'customer' })
  @IsOptional()
  @IsEnum(['customer', 'driver'])
  role?: string;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  @Length(2, 10)
  language?: string;

  @ApiPropertyOptional({ example: 'REF123' })
  @IsOptional()
  @IsString()
  referralCode?: string;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '+919876543210' })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(4, 8)
  otp: string;

  @ApiProperty({ enum: ['registration', 'login', 'password_reset'] })
  @IsEnum(['registration', 'login', 'password_reset'])
  purpose: string;
}

export class SendOtpDto {
  @ApiProperty({ example: '+919876543210' })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({ enum: ['registration', 'login', 'password_reset'] })
  @IsEnum(['registration', 'login', 'password_reset'])
  purpose: string;
}

export class LoginWithPasswordDto {
  @ApiProperty({ example: '+919876543210 or user@PUSHAPKA.com' })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  password: string;
}

export class LoginWithOtpDto {
  @ApiProperty({ example: '+919876543210' })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(4, 8)
  otp: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class LogoutDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  refreshToken?: string;

  @ApiPropertyOptional({ description: 'Logout from all devices' })
  @IsOptional()
  @IsBoolean()
  allDevices?: boolean;
}

export class SocialAuthDto {
  @ApiProperty({ enum: ['google', 'apple'] })
  @IsEnum(['google', 'apple'])
  provider: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  accessToken: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  idToken?: string;
}

export class MfaVerifyDto {
  @ApiProperty({ description: 'MFA token received after password login' })
  @IsString()
  @IsNotEmpty()
  mfaToken: string;

  @ApiProperty({ description: '6-digit TOTP code from authenticator app' })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  totpCode: string;
}

