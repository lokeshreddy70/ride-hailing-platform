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
import { PricingService } from '../pricing/pricing.service';
import { DispatchService } from './dispatch.service';
import { BookingGateway } from '../../gateways/booking.gateway';
import type { CreateBookingDto } from './dto/create-booking.dto';
import type { Ride, RideStatus, DriverProfile, PricingEstimate } from './types';

@Injectable()
export class BookingService {
  private readonly DRIVER_SEARCH_RADIUS_KM = 10;
  private readonly DRIVER_SEARCH_TIMEOUT_MS = 30000;
  private readonly OTP_TTL_SECONDS = 3600;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly kafka: KafkaProducerService,
    private readonly pricing: PricingService,
    private readonly dispatch: DispatchService,
    private readonly gateway: BookingGateway,
  ) {}

  async estimateFare(dto: {
    pickupLat: number;
    pickupLng: number;
    dropoffLat: number;
    dropoffLng: number;
    vehicleCategory: string;
    cityId?: string;
  }): Promise<PricingEstimate[]> {
    return this.pricing.estimateMultiple(dto);
  }

  async createBooking(customerId: string, dto: CreateBookingDto): Promise<Ride> {
    await this.validateCustomerCanBook(customerId);

    const existingActiveRide = await this.db.query<{ id: string }>(
      `SELECT id FROM rides
       WHERE customer_id = $1 AND status IN ('searching', 'driver_assigned', 'driver_arriving', 'in_progress')
       LIMIT 1`,
      [customerId],
    );

    if (existingActiveRide.rows.length > 0) {
      throw new ConflictException('You already have an active ride');
    }

    const pricingRule = await this.pricing.getActiveRule(dto.vehicleCategory, dto.cityId);
    const fareEstimate = await this.pricing.calculateFare(pricingRule, dto);

    const rideId = uuidv4();
    const otp = this.generateOtp();

    const scheduleTime = dto.scheduledAt ? new Date(dto.scheduledAt) : null;
    const isScheduled = scheduleTime !== null;

    if (isScheduled && scheduleTime! <= new Date()) {
      throw new BadRequestException('Scheduled time must be in the future');
    }

    const insertResult = await this.db.query<Ride>(
      `INSERT INTO rides (
        id, customer_id, pricing_rule_id, type, status,
        pickup_location, pickup_address, pickup_place_id,
        dropoff_location, dropoff_address, dropoff_place_id,
        waypoints, estimated_distance_km, estimated_duration_min,
        estimated_fare, base_fare, distance_fare, time_fare,
        surge_multiplier, booking_fee, night_surcharge, promo_discount, promo_code,
        payment_method, otp, is_scheduled, scheduled_at,
        passenger_count, notes, corporate_account_id, cost_center
      ) VALUES (
        $1, $2, $3, $4, $5,
        ST_SetSRID(ST_MakePoint($6, $7), 4326), $8, $9,
        ST_SetSRID(ST_MakePoint($10, $11), 4326), $12, $13,
        $14, $15, $16,
        $17, $18, $19, $20,
        $21, $22, $23, $24, $25,
        $26, $27, $28, $29,
        $30, $31, $32, $33
      ) RETURNING *`,
      [
        rideId, customerId, pricingRule?.id ?? null, dto.vehicleCategory,
        isScheduled ? 'scheduled' : 'searching',
        dto.pickupLng, dto.pickupLat, dto.pickupAddress, dto.pickupPlaceId ?? null,
        dto.dropoffLng, dto.dropoffLat, dto.dropoffAddress, dto.dropoffPlaceId ?? null,
        JSON.stringify(dto.waypoints ?? []), fareEstimate.distanceKm, fareEstimate.durationMin,
        fareEstimate.totalFare, fareEstimate.baseFare, fareEstimate.distanceFare, fareEstimate.timeFare,
        fareEstimate.surgeMultiplier, fareEstimate.bookingFee, fareEstimate.nightSurcharge,
        fareEstimate.promoDiscount, dto.promoCode ?? null,
        dto.paymentMethod ?? 'wallet', otp, isScheduled, scheduleTime,
        dto.passengerCount ?? 1, dto.notes ?? null,
        dto.corporateAccountId ?? null, dto.costCenter ?? null,
      ],
    );

    const ride = insertResult.rows[0];

    await this.kafka.emit('ride.created', {
      rideId,
      customerId,
      type: dto.vehicleCategory,
      isScheduled,
      scheduledAt: scheduleTime?.toISOString(),
      pickup: { lat: dto.pickupLat, lng: dto.pickupLng, address: dto.pickupAddress },
      dropoff: { lat: dto.dropoffLat, lng: dto.dropoffLng, address: dto.dropoffAddress },
      estimatedFare: fareEstimate.totalFare,
      timestamp: new Date().toISOString(),
    });

    if (!isScheduled) {
      setImmediate(() => this.dispatch.findAndAssignDriver(rideId, dto, fareEstimate).catch(console.error));
    }

    return ride;
  }

  async acceptRide(driverId: string, rideId: string): Promise<Ride> {
    const ride = await this.getRideById(rideId);
    if (!ride) throw new NotFoundException('Ride not found');
    if (ride.status !== 'searching') throw new ConflictException('Ride is no longer available');

    const driver = await this.db.query<DriverProfile>(
      'SELECT * FROM driver_profiles WHERE id = $1 AND status = $2',
      [driverId, 'available'],
    );
    if (!driver.rows[0]) throw new ForbiddenException('Driver not available');

    const vehicle = await this.db.query<{ id: string }>(
      'SELECT id FROM vehicles WHERE id = $1 AND status = $2',
      [driver.rows[0].active_vehicle_id, 'active'],
    );
    if (!vehicle.rows[0]) throw new BadRequestException('No active vehicle assigned');

    const assigned = await this.db.query<Ride>(
      `UPDATE rides SET
        status = 'driver_assigned',
        driver_id = $1,
        vehicle_id = $2,
        driver_assigned_at = NOW()
       WHERE id = $3 AND status = 'searching'
       RETURNING *`,
      [driverId, vehicle.rows[0].id, rideId],
    );

    if (assigned.rows.length === 0) throw new ConflictException('Ride was already taken');

    await this.db.query(
      `UPDATE driver_profiles SET status = 'on_trip', updated_at = NOW() WHERE id = $1`,
      [driverId],
    );

    await this.redis.del(`ride_dispatch:${rideId}`);

    await this.kafka.emit('ride.driver_assigned', {
      rideId,
      driverId,
      customerId: ride.customer_id,
      vehicleId: vehicle.rows[0].id,
      timestamp: new Date().toISOString(),
    });

    this.gateway.notifyCustomer(ride.customer_id, 'driver_assigned', {
      rideId,
      driverId,
      estimatedArrivalMin: 5,
    });

    return assigned.rows[0];
  }

  async driverArrived(driverId: string, rideId: string): Promise<void> {
    const ride = await this.getRideByIdAndDriver(rideId, driverId);
    if (ride.status !== 'driver_assigned') throw new BadRequestException('Invalid ride status');

    await this.db.query(
      `UPDATE rides SET status = 'driver_arriving', driver_arrived_at = NOW() WHERE id = $1`,
      [rideId],
    );

    await this.kafka.emit('ride.driver_arrived', { rideId, driverId, timestamp: new Date().toISOString() });
    this.gateway.notifyCustomer(ride.customer_id, 'driver_arrived', { rideId });
  }

  async startTrip(driverId: string, rideId: string, customerOtp: string): Promise<Ride> {
    const ride = await this.getRideByIdAndDriver(rideId, driverId);

    if (!['driver_assigned', 'driver_arriving'].includes(ride.status)) {
      throw new BadRequestException('Invalid ride status to start');
    }

    if (ride.otp !== customerOtp) throw new BadRequestException('Invalid OTP');

    const updatedRide = await this.db.query<Ride>(
      `UPDATE rides SET status = 'in_progress', otp_verified = true, trip_started_at = NOW() WHERE id = $1 RETURNING *`,
      [rideId],
    );

    await this.kafka.emit('ride.started', {
      rideId,
      driverId,
      customerId: ride.customer_id,
      timestamp: new Date().toISOString(),
    });

    this.gateway.notifyCustomer(ride.customer_id, 'trip_started', { rideId });

    return updatedRide.rows[0];
  }

  async completeTrip(driverId: string, rideId: string, tripData: {
    actualDistanceKm: number;
    finalLocation: { lat: number; lng: number };
  }): Promise<Ride> {
    const ride = await this.getRideByIdAndDriver(rideId, driverId);
    if (ride.status !== 'in_progress') throw new BadRequestException('Ride not in progress');

    const durationMin = Math.round((Date.now() - new Date(ride.trip_started_at).getTime()) / 60000);
    const pricingRule = await this.pricing.getRuleById(ride.pricing_rule_id);
    const finalFare = await this.pricing.calculateActualFare(pricingRule, {
      distanceKm: tripData.actualDistanceKm,
      durationMin,
      surgeMultiplier: ride.surge_multiplier,
      promoDiscount: ride.promo_discount,
    });

    const updatedRide = await this.db.query<Ride>(
      `UPDATE rides SET
        status = 'completed',
        actual_distance_km = $1,
        actual_duration_min = $2,
        final_fare = $3,
        trip_completed_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [tripData.actualDistanceKm, durationMin, finalFare, rideId],
    );

    await this.db.query(
      `UPDATE driver_profiles SET status = 'available', updated_at = NOW() WHERE id = $1`,
      [driverId],
    );

    await this.kafka.emit('ride.completed', {
      rideId,
      driverId,
      customerId: ride.customer_id,
      finalFare,
      distanceKm: tripData.actualDistanceKm,
      durationMin,
      paymentMethod: ride.payment_method,
      timestamp: new Date().toISOString(),
    });

    this.gateway.notifyCustomer(ride.customer_id, 'trip_completed', {
      rideId,
      finalFare,
      distanceKm: tripData.actualDistanceKm,
    });

    return updatedRide.rows[0];
  }

  async cancelRide(cancelledBy: string, rideId: string, reason: string, role: string): Promise<void> {
    const ride = await this.getRideById(rideId);
    if (!ride) throw new NotFoundException('Ride not found');

    if (!['searching', 'driver_assigned', 'driver_arriving'].includes(ride.status)) {
      throw new BadRequestException('Cannot cancel ride in current status');
    }

    if (role === 'customer' && ride.customer_id !== cancelledBy) throw new ForbiddenException();
    if (role === 'driver' && ride.driver_id !== cancelledBy) throw new ForbiddenException();

    await this.db.query(
      `UPDATE rides SET
        status = 'cancelled',
        cancelled_at = NOW(),
        cancellation_reason = $1,
        cancelled_by = $2
       WHERE id = $3`,
      [reason, cancelledBy, rideId],
    );

    if (ride.driver_id) {
      await this.db.query(
        `UPDATE driver_profiles SET status = 'available' WHERE id = $1`,
        [ride.driver_id],
      );
    }

    await this.kafka.emit('ride.cancelled', {
      rideId,
      cancelledBy,
      reason,
      customerId: ride.customer_id,
      driverId: ride.driver_id,
      timestamp: new Date().toISOString(),
    });

    if (ride.driver_id) {
      this.gateway.notifyDriver(ride.driver_id, 'ride_cancelled', { rideId, reason });
    }
    this.gateway.notifyCustomer(ride.customer_id, 'ride_cancelled', { rideId, reason });
  }

  async getRideDetails(rideId: string, userId: string): Promise<Ride> {
    const result = await this.db.query<Ride>(
      `SELECT r.*,
        json_build_object(
          'id', u.id, 'firstName', u.first_name, 'lastName', u.last_name,
          'phone', u.phone, 'avatarUrl', u.avatar_url
        ) as customer,
        json_build_object(
          'id', dp.id, 'userId', dp.user_id,
          'firstName', du.first_name, 'lastName', du.last_name,
          'phone', du.phone, 'avatarUrl', du.avatar_url,
          'rating', tp.rating
        ) as driver,
        json_build_object(
          'id', v.id, 'make', v.make, 'model', v.model,
          'year', v.year, 'color', v.color, 'plateNumber', v.plate_number,
          'thumbnailUrl', v.thumbnail_url
        ) as vehicle
       FROM rides r
       LEFT JOIN users u ON u.id = r.customer_id
       LEFT JOIN driver_profiles dp ON dp.id = r.driver_id
       LEFT JOIN users du ON du.id = dp.user_id
       LEFT JOIN trust_profiles tp ON tp.user_id = dp.user_id
       LEFT JOIN vehicles v ON v.id = r.vehicle_id
       WHERE r.id = $1`,
      [rideId],
    );

    if (!result.rows[0]) throw new NotFoundException('Ride not found');
    return result.rows[0];
  }

  async getRideHistory(userId: string, role: string, page: number, limit: number): Promise<{ rides: Ride[]; total: number; page: number }> {
    const offset = (page - 1) * limit;
    const whereClause = role === 'driver' ? 'r.driver_id = (SELECT id FROM driver_profiles WHERE user_id = $1)' : 'r.customer_id = $1';

    const [ridesResult, countResult] = await Promise.all([
      this.db.query<Ride>(
        `SELECT r.*, v.make, v.model, v.color, v.plate_number
         FROM rides r
         LEFT JOIN vehicles v ON v.id = r.vehicle_id
         WHERE ${whereClause} AND r.status IN ('completed', 'cancelled')
         ORDER BY r.created_at DESC
         LIMIT $2 OFFSET $3`,
        [userId, limit, offset],
      ),
      this.db.query<{ count: string }>(
        `SELECT COUNT(*) FROM rides r WHERE ${whereClause} AND r.status IN ('completed', 'cancelled')`,
        [userId],
      ),
    ]);

    return {
      rides: ridesResult.rows,
      total: parseInt(countResult.rows[0].count),
      page,
    };
  }

  private async validateCustomerCanBook(customerId: string): Promise<void> {
    const user = await this.db.query<{ status: string; fraud_score: number }>(
      `SELECT u.status, COALESCE(tp.fraud_score, 0) as fraud_score
       FROM users u
       LEFT JOIN trust_profiles tp ON tp.user_id = u.id
       WHERE u.id = $1`,
      [customerId],
    );

    if (!user.rows[0]) throw new NotFoundException('User not found');
    const u = user.rows[0];

    if (u.status !== 'active') throw new ForbiddenException(`Account status: ${u.status}`);
    if (u.fraud_score > 90) throw new ForbiddenException('Account restricted due to suspicious activity');
  }

  private async getRideById(rideId: string): Promise<Ride> {
    const result = await this.db.query<Ride>('SELECT * FROM rides WHERE id = $1', [rideId]);
    return result.rows[0];
  }

  private async getRideByIdAndDriver(rideId: string, driverId: string): Promise<Ride> {
    const result = await this.db.query<Ride>(
      'SELECT * FROM rides WHERE id = $1 AND driver_id = $2',
      [rideId, driverId],
    );
    if (!result.rows[0]) throw new ForbiddenException('Ride not found or unauthorized');
    return result.rows[0];
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
}
