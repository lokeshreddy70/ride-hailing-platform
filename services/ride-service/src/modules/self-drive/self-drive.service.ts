import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';
import { DatabaseService } from '../../database/database.service';
import { RedisService } from '../../redis/redis.service';
import { KafkaProducerService } from '../../kafka/kafka-producer.service';

interface SelfDriveBookingDto {
  vehicleId: string;
  startTime: string;
  endTime: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  paymentMethod: string;
}

interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  color: string;
  plateNumber: string;
  iotDeviceId: string;
  lockStatus: string;
  engineStatus: string;
  batteryPercent: number;
  fuelPercent: number;
  category: string;
}

@Injectable()
export class SelfDriveService {
  private readonly DEPOSIT_MULTIPLIER = 3;
  private readonly UNLOCK_CODE_TTL = 600;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly kafka: KafkaProducerService,
  ) {}

  async browseAvailableVehicles(params: {
    lat: number;
    lng: number;
    radiusKm: number;
    category?: string;
    startTime: string;
    endTime: string;
  }): Promise<any[]> {
    const startDt = new Date(params.startTime);
    const endDt = new Date(params.endTime);

    if (startDt <= new Date()) throw new BadRequestException('Start time must be in the future');
    if (endDt <= startDt) throw new BadRequestException('End time must be after start time');

    const result = await this.db.query<any>(
      `SELECT
        v.*,
        ST_Distance(v.current_location::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) / 1000 AS distance_km,
        pr.hourly_rate, pr.daily_rate,
        (
          SELECT COUNT(*) FROM self_drive_bookings sdb
          WHERE sdb.vehicle_id = v.id
            AND sdb.status NOT IN ('cancelled', 'completed')
            AND (sdb.start_time, sdb.end_time) OVERLAPS ($3::timestamptz, $4::timestamptz)
        ) AS conflict_count
       FROM vehicles v
       LEFT JOIN pricing_rules pr ON pr.vehicle_category = v.category AND pr.is_active = true
       WHERE v.is_self_drive = true
         AND v.status = 'active'
         AND ($5::text IS NULL OR v.category = $5)
         AND ST_DWithin(
           v.current_location::geography,
           ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           $6 * 1000
         )
       HAVING (
         SELECT COUNT(*) FROM self_drive_bookings sdb
         WHERE sdb.vehicle_id = v.id
           AND sdb.status NOT IN ('cancelled', 'completed')
           AND (sdb.start_time, sdb.end_time) OVERLAPS ($3::timestamptz, $4::timestamptz)
       ) = 0
       ORDER BY distance_km ASC
       LIMIT 20`,
      [params.lng, params.lat, params.startTime, params.endTime, params.category ?? null, params.radiusKm],
    );

    return result.rows;
  }

  async createBooking(customerId: string, dto: SelfDriveBookingDto): Promise<any> {
    await this.validateCustomerForSelfDrive(customerId);

    const vehicle = await this.db.query<Vehicle>(
      'SELECT * FROM vehicles WHERE id = $1 AND is_self_drive = true AND status = $2',
      [dto.vehicleId, 'active'],
    );

    if (!vehicle.rows[0]) throw new NotFoundException('Vehicle not available for self-drive');

    const conflict = await this.db.query<{ count: string }>(
      `SELECT COUNT(*) FROM self_drive_bookings
       WHERE vehicle_id = $1
         AND status NOT IN ('cancelled', 'completed')
         AND (start_time, end_time) OVERLAPS ($2::timestamptz, $3::timestamptz)`,
      [dto.vehicleId, dto.startTime, dto.endTime],
    );

    if (parseInt(conflict.rows[0].count) > 0) {
      throw new ConflictException('Vehicle is not available for the selected time slot');
    }

    const startDt = new Date(dto.startTime);
    const endDt = new Date(dto.endTime);
    const totalHours = (endDt.getTime() - startDt.getTime()) / 3600000;

    const pricing = await this.db.query<{ hourly_rate: number; daily_rate: number }>(
      'SELECT base_fare as hourly_rate, per_km_rate as daily_rate FROM pricing_rules WHERE vehicle_category = $1 AND is_active = true LIMIT 1',
      [vehicle.rows[0].category],
    );

    const hourlyRate = pricing.rows[0]?.hourly_rate ?? 200;
    const baseAmount = totalHours <= 24 ? totalHours * hourlyRate : Math.ceil(totalHours / 24) * (hourlyRate * 20);
    const depositAmount = baseAmount * this.DEPOSIT_MULTIPLIER;

    const bookingId = uuidv4();
    const unlockCode = crypto.randomInt(100000, 999999).toString();

    const booking = await this.db.query(
      `INSERT INTO self_drive_bookings (
        id, customer_id, vehicle_id, status,
        pickup_address, pickup_location,
        start_time, end_time,
        hourly_rate, base_amount, deposit_amount, total_amount,
        payment_method, unlock_code, unlock_expiry,
        kyc_verified, license_verified
       ) VALUES (
        $1, $2, $3, 'confirmed',
        $4, ST_SetSRID(ST_MakePoint($5, $6), 4326),
        $7, $8,
        $9, $10, $11, $12,
        $13, $14, $15,
        true, true
       ) RETURNING *`,
      [
        bookingId, customerId, dto.vehicleId, dto.pickupAddress,
        dto.pickupLng, dto.pickupLat,
        dto.startTime, dto.endTime,
        hourlyRate, baseAmount, depositAmount, baseAmount + depositAmount,
        dto.paymentMethod, unlockCode,
        new Date(startDt.getTime() + 30 * 60000),
      ],
    );

    await this.kafka.emit('self_drive.booked', {
      bookingId,
      customerId,
      vehicleId: dto.vehicleId,
      startTime: dto.startTime,
      endTime: dto.endTime,
      totalAmount: baseAmount + depositAmount,
      timestamp: new Date().toISOString(),
    });

    return {
      ...booking.rows[0],
      vehicle: vehicle.rows[0],
    };
  }

  async unlockVehicle(customerId: string, bookingId: string, enteredCode: string): Promise<{ success: boolean; message: string }> {
    const booking = await this.db.query<any>(
      `SELECT * FROM self_drive_bookings WHERE id = $1 AND customer_id = $2`,
      [bookingId, customerId],
    );

    if (!booking.rows[0]) throw new NotFoundException('Booking not found');
    const b = booking.rows[0];

    if (b.status !== 'confirmed') throw new BadRequestException('Booking not in confirmed state');

    const now = new Date();
    const startTime = new Date(b.start_time);
    const unlockWindow = 15 * 60 * 1000;

    if (Math.abs(now.getTime() - startTime.getTime()) > unlockWindow) {
      throw new BadRequestException('Vehicle can only be unlocked within 15 minutes of the booking start time');
    }

    if (b.unlock_code !== enteredCode) throw new BadRequestException('Invalid unlock code');

    const vehicle = await this.db.query<Vehicle>('SELECT * FROM vehicles WHERE id = $1', [b.vehicle_id]);
    if (!vehicle.rows[0]) throw new NotFoundException('Vehicle not found');

    await this.sendUnlockCommand(vehicle.rows[0].iotDeviceId, bookingId);

    await this.db.query(
      `UPDATE self_drive_bookings SET status = 'vehicle_unlocked', actual_start = NOW() WHERE id = $1`,
      [bookingId],
    );

    await this.db.query(`UPDATE vehicles SET lock_status = 'unlocked' WHERE id = $1`, [vehicle.rows[0].id]);

    await this.kafka.emit('self_drive.vehicle_unlocked', {
      bookingId,
      customerId,
      vehicleId: b.vehicle_id,
      timestamp: new Date().toISOString(),
    });

    return { success: true, message: 'Vehicle unlocked successfully. Safe travels!' };
  }

  async startTrip(customerId: string, bookingId: string): Promise<void> {
    const booking = await this.db.query<any>(
      'SELECT * FROM self_drive_bookings WHERE id = $1 AND customer_id = $2',
      [bookingId, customerId],
    );

    if (!booking.rows[0] || booking.rows[0].status !== 'vehicle_unlocked') {
      throw new BadRequestException('Vehicle must be unlocked before starting trip');
    }

    const vehicle = await this.db.query<Vehicle>('SELECT * FROM vehicles WHERE id = $1', [booking.rows[0].vehicle_id]);

    await this.sendStartEngineCommand(vehicle.rows[0].iotDeviceId, bookingId);

    await this.db.query(
      'UPDATE self_drive_bookings SET status = $1 WHERE id = $2',
      ['in_progress', bookingId],
    );

    await this.db.query('UPDATE vehicles SET engine_status = $1 WHERE id = $2', ['on', vehicle.rows[0].id]);

    await this.kafka.emit('self_drive.trip_started', { bookingId, customerId, timestamp: new Date().toISOString() });
  }

  async endTrip(customerId: string, bookingId: string, postTripPhotos: string[]): Promise<any> {
    const booking = await this.db.query<any>(
      'SELECT * FROM self_drive_bookings WHERE id = $1 AND customer_id = $2',
      [bookingId, customerId],
    );

    if (!booking.rows[0] || booking.rows[0].status !== 'in_progress') {
      throw new BadRequestException('Trip not in progress');
    }

    const b = booking.rows[0];
    const vehicle = await this.db.query<any>('SELECT * FROM vehicles WHERE id = $1', [b.vehicle_id]);
    const v = vehicle.rows[0];

    const actualEnd = new Date();
    const actualHours = (actualEnd.getTime() - new Date(b.actual_start).getTime()) / 3600000;
    const lateFee = actualEnd > new Date(b.end_time)
      ? (actualHours - (new Date(b.end_time).getTime() - new Date(b.actual_start).getTime()) / 3600000) * b.hourly_rate * 1.5
      : 0;

    const endOdometer = v.odometer_km;
    const actualBaseAmount = actualHours * b.hourly_rate;

    await this.db.query(
      `UPDATE self_drive_bookings SET
        status = 'completed',
        actual_end = $1,
        end_odometer = $2,
        end_fuel_percent = $3,
        post_trip_photos = $4,
        late_fee = $5,
        total_amount = $6
       WHERE id = $7`,
      [actualEnd, endOdometer, v.current_battery_percent ?? v.current_fuel_percent, JSON.stringify(postTripPhotos), lateFee, actualBaseAmount + lateFee, bookingId],
    );

    await this.sendLockCommand(v.iot_device_id, bookingId);
    await this.db.query('UPDATE vehicles SET engine_status = $1, lock_status = $2 WHERE id = $3', ['off', 'locked', v.id]);

    await this.kafka.emit('self_drive.trip_ended', {
      bookingId,
      customerId,
      vehicleId: b.vehicle_id,
      actualHours,
      lateFee,
      totalAmount: actualBaseAmount + lateFee,
      timestamp: new Date().toISOString(),
    });

    return { totalAmount: actualBaseAmount + lateFee, lateFee, depositRefundable: lateFee === 0 };
  }

  async reportDamage(customerId: string, bookingId: string, description: string, photos: string[]): Promise<void> {
    await this.db.query(
      `UPDATE self_drive_bookings SET
        damage_reported = true,
        damage_description = $1,
        post_trip_photos = $2
       WHERE id = $3 AND customer_id = $4`,
      [description, JSON.stringify(photos), bookingId, customerId],
    );

    await this.kafka.emit('self_drive.damage_reported', { bookingId, customerId, description, timestamp: new Date().toISOString() });
  }

  private async validateCustomerForSelfDrive(customerId: string): Promise<void> {
    const kyc = await this.db.query<{ status: string }>(
      'SELECT status FROM kyc_submissions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [customerId],
    );

    if (!kyc.rows[0] || kyc.rows[0].status !== 'approved') {
      throw new ForbiddenException('KYC verification required for self-drive booking');
    }

    const license = await this.db.query<{ verified: boolean; expires_at: Date }>(
      `SELECT verified, expires_at FROM user_documents
       WHERE user_id = $1 AND document_type = 'driving_license' AND verified = true
       ORDER BY created_at DESC LIMIT 1`,
      [customerId],
    );

    if (!license.rows[0]) throw new ForbiddenException('Valid driving license required');
    if (new Date() > license.rows[0].expires_at) throw new ForbiddenException('Driving license expired');
  }

  private async sendUnlockCommand(iotDeviceId: string, bookingId: string): Promise<void> {
    await this.kafka.emit('iot.vehicle_command', {
      deviceId: iotDeviceId,
      command: 'UNLOCK',
      bookingId,
      timestamp: new Date().toISOString(),
    });
  }

  private async sendLockCommand(iotDeviceId: string, bookingId: string): Promise<void> {
    await this.kafka.emit('iot.vehicle_command', {
      deviceId: iotDeviceId,
      command: 'LOCK',
      bookingId,
      timestamp: new Date().toISOString(),
    });
  }

  private async sendStartEngineCommand(iotDeviceId: string, bookingId: string): Promise<void> {
    await this.kafka.emit('iot.vehicle_command', {
      deviceId: iotDeviceId,
      command: 'ENGINE_ON',
      bookingId,
      timestamp: new Date().toISOString(),
    });
  }
}
