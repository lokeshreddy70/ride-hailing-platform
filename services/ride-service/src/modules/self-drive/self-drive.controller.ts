import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  Headers,
  BadRequestException,
  ParseFloatPipe,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  ArrayNotEmpty,
} from 'class-validator';
import { SelfDriveService } from './self-drive.service';

class BrowseSelfDriveDto {
  @Type(() => Number)
  @IsNumber()
  lat: number;

  @Type(() => Number)
  @IsNumber()
  lng: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  radiusKm?: number;

  @IsString()
  startTime: string;

  @IsString()
  endTime: string;

  @IsString()
  @IsOptional()
  category?: string;
}

class CreateSelfDriveBookingDto {
  @IsString()
  vehicleId: string;

  @IsString()
  startTime: string;

  @IsString()
  endTime: string;

  @IsString()
  pickupAddress: string;

  @Type(() => Number)
  @IsNumber()
  pickupLat: number;

  @Type(() => Number)
  @IsNumber()
  pickupLng: number;

  @IsString()
  paymentMethod: string;
}

class UnlockVehicleDto {
  @IsString()
  unlockCode: string;
}

class EndTripDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  postTripPhotos: string[];
}

class DamageReportDto {
  @IsString()
  description: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  photos: string[];
}

@Controller('self-drive')
export class SelfDriveController {
  constructor(private readonly selfDriveService: SelfDriveService) {}

  private resolveCustomerId(customerId?: string | string[]): string {
    const id = Array.isArray(customerId) ? customerId[0] : customerId;
    if (!id || typeof id !== 'string' || !id.trim()) {
      throw new BadRequestException('Missing x-customer-id header');
    }
    return id;
  }

  @Get('available')
  async browseAvailableVehicles(
    @Headers('x-customer-id') customerIdHeader: string | string[],
    @Query() query: BrowseSelfDriveDto,
  ) {
    const customerId = this.resolveCustomerId(customerIdHeader);
    const radiusKm = query.radiusKm ?? 10;
    return this.selfDriveService.browseAvailableVehicles({
      lat: query.lat,
      lng: query.lng,
      radiusKm,
      category: query.category,
      startTime: query.startTime,
      endTime: query.endTime,
    });
  }

  @Post('book')
  async createBooking(
    @Headers('x-customer-id') customerIdHeader: string | string[],
    @Body() dto: CreateSelfDriveBookingDto,
  ) {
    const customerId = this.resolveCustomerId(customerIdHeader);
    return this.selfDriveService.createBooking(customerId, dto);
  }

  @Post(':bookingId/unlock')
  async unlockVehicle(
    @Headers('x-customer-id') customerIdHeader: string | string[],
    @Param('bookingId') bookingId: string,
    @Body() dto: UnlockVehicleDto,
  ) {
    const customerId = this.resolveCustomerId(customerIdHeader);
    return this.selfDriveService.unlockVehicle(customerId, bookingId, dto.unlockCode);
  }

  @Post(':bookingId/start')
  async startTrip(
    @Headers('x-customer-id') customerIdHeader: string | string[],
    @Param('bookingId') bookingId: string,
  ) {
    const customerId = this.resolveCustomerId(customerIdHeader);
    await this.selfDriveService.startTrip(customerId, bookingId);
    return { success: true };
  }

  @Post(':bookingId/end')
  async endTrip(
    @Headers('x-customer-id') customerIdHeader: string | string[],
    @Param('bookingId') bookingId: string,
    @Body() dto: EndTripDto,
  ) {
    const customerId = this.resolveCustomerId(customerIdHeader);
    return this.selfDriveService.endTrip(customerId, bookingId, dto.postTripPhotos);
  }

  @Post(':bookingId/damage')
  async reportDamage(
    @Headers('x-customer-id') customerIdHeader: string | string[],
    @Param('bookingId') bookingId: string,
    @Body() dto: DamageReportDto,
  ) {
    const customerId = this.resolveCustomerId(customerIdHeader);
    await this.selfDriveService.reportDamage(customerId, bookingId, dto.description, dto.photos);
    return { success: true };
  }
}
