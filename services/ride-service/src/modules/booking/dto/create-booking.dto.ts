import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateBookingDto {
  @IsNumber()
  pickupLat: number;

  @IsNumber()
  pickupLng: number;

  @IsNumber()
  dropoffLat: number;

  @IsNumber()
  dropoffLng: number;

  @IsString()
  @IsNotEmpty()
  pickupAddress: string;

  @IsString()
  @IsNotEmpty()
  dropoffAddress: string;

  @IsString()
  @IsOptional()
  pickupPlaceId?: string;

  @IsString()
  @IsOptional()
  dropoffPlaceId?: string;

  @IsArray()
  @IsOptional()
  waypoints?: Array<{ lat: number; lng: number }>;

  @IsString()
  @IsNotEmpty()
  vehicleCategory: string;

  @IsString()
  @IsOptional()
  cityId?: string;

  @IsString()
  @IsOptional()
  promoCode?: string;

  @IsString()
  @IsOptional()
  paymentMethod?: string;

  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  passengerCount?: number;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  corporateAccountId?: string;

  @IsString()
  @IsOptional()
  costCenter?: string;
}
