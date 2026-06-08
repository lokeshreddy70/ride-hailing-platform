import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { RedisService } from '../../redis/redis.service';
import { KafkaProducerService } from '../../kafka/kafka-producer.service';
import { BookingGateway } from '../../gateways/booking.gateway';
import type { CreateBookingDto } from './dto/create-booking.dto';
import type { PricingEstimate } from './types';

interface NearbyDriver {
  id: string;
  userId: string;
  distanceKm: number;
  rating: number;
  acceptanceRate: number;
  score: number;
}

@Injectable()
export class DispatchService {
  private readonly logger = new Logger(DispatchService.name);
  private readonly SEARCH_RADIUS_KM = 10;
  private readonly DRIVER_RESPONSE_TIMEOUT_MS = 20000;
  private readonly MAX_DISPATCH_ATTEMPTS = 5;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly kafka: KafkaProducerService,
    private readonly gateway: BookingGateway,
  ) {}

  async findAndAssignDriver(rideId: string, dto: CreateBookingDto, fareEstimate: PricingEstimate): Promise<void> {
    const dispatchKey = `ride_dispatch:${rideId}`;
    await this.redis.setex(dispatchKey, 300, JSON.stringify({ status: 'searching', attempts: 0 }));

    let attempt = 0;
    let searchRadius = this.SEARCH_RADIUS_KM;

    while (attempt < this.MAX_DISPATCH_ATTEMPTS) {
      const rideStillSearching = await this.checkRideStatus(rideId);
      if (!rideStillSearching) return;

      const drivers = await this.findNearbyDrivers(dto.pickupLat, dto.pickupLng, dto.vehicleCategory, searchRadius, rideId);

      if (drivers.length === 0) {
        attempt++;
        searchRadius = Math.min(searchRadius * 1.5, 30);
        await this.sleep(3000);
        continue;
      }

      const accepted = await this.broadcastToDrivers(rideId, drivers, dto, fareEstimate);

      if (accepted) {
        this.logger.log(`Ride ${rideId} dispatched to driver ${accepted} on attempt ${attempt + 1}`);
        return;
      }

      attempt++;
      searchRadius = Math.min(searchRadius * 1.5, 30);
    }

    await this.db.query(
      `UPDATE rides SET status = 'cancelled', cancellation_reason = 'no_driver_found', cancelled_at = NOW() WHERE id = $1`,
      [rideId],
    );

    const ride = await this.db.query<{ customer_id: string }>('SELECT customer_id FROM rides WHERE id = $1', [rideId]);
    if (ride.rows[0]) {
      this.gateway.notifyCustomer(ride.rows[0].customer_id, 'no_driver_found', { rideId });
    }

    await this.kafka.emit('ride.no_driver_found', { rideId, timestamp: new Date().toISOString() });
    await this.redis.del(dispatchKey);
  }

  private async findNearbyDrivers(lat: number, lng: number, vehicleCategory: string, radiusKm: number, rideId: string): Promise<NearbyDriver[]> {
    const result = await this.db.query<NearbyDriver>(
      `SELECT
        dp.id,
        dp.user_id,
        ST_Distance(dp.current_location::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) / 1000 AS distance_km,
        tp.rating,
        dp.acceptance_rate,
        (
          (1.0 / GREATEST(ST_Distance(dp.current_location::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) / 1000, 0.1)) * 40 +
          tp.rating * 10 +
          dp.acceptance_rate * 0.5
        ) AS score
       FROM driver_profiles dp
       JOIN trust_profiles tp ON tp.user_id = dp.user_id
       JOIN vehicles v ON v.id = dp.active_vehicle_id
       WHERE dp.is_online = true
         AND dp.status = 'available'
         AND v.status = 'active'
         AND $3 = ANY(v.category::text[])
         AND ST_DWithin(
           dp.current_location::geography,
           ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           $4 * 1000
         )
         AND dp.id NOT IN (
           SELECT UNNEST(string_to_array(COALESCE(redis_excluded.drivers, ''), ','))::uuid
           FROM (SELECT NULL AS drivers) AS redis_excluded
         )
       ORDER BY score DESC
       LIMIT 10`,
      [lng, lat, vehicleCategory, radiusKm],
    );

    return result.rows;
  }

  private async broadcastToDrivers(
    rideId: string,
    drivers: NearbyDriver[],
    dto: CreateBookingDto,
    fareEstimate: PricingEstimate,
  ): Promise<string | null> {
    for (const driver of drivers) {
      const rideStillSearching = await this.checkRideStatus(rideId);
      if (!rideStillSearching) return null;

      const accepted = await this.offerRideToDriver(rideId, driver, dto, fareEstimate);
      if (accepted) return driver.id;
    }
    return null;
  }

  private async offerRideToDriver(
    rideId: string,
    driver: NearbyDriver,
    dto: CreateBookingDto,
    fareEstimate: PricingEstimate,
  ): Promise<boolean> {
    const offerKey = `ride_offer:${rideId}:${driver.id}`;
    await this.redis.setex(offerKey, Math.floor(this.DRIVER_RESPONSE_TIMEOUT_MS / 1000), 'pending');

    this.gateway.notifyDriver(driver.id, 'ride_offer', {
      rideId,
      pickupAddress: dto.pickupAddress,
      dropoffAddress: dto.dropoffAddress,
      pickupLat: dto.pickupLat,
      pickupLng: dto.pickupLng,
      estimatedFare: fareEstimate.totalFare,
      estimatedDistanceKm: fareEstimate.distanceKm,
      estimatedDurationMin: fareEstimate.durationMin,
      vehicleCategory: dto.vehicleCategory,
      distanceKm: driver.distanceKm,
      timeoutMs: this.DRIVER_RESPONSE_TIMEOUT_MS,
    });

    const startTime = Date.now();
    while (Date.now() - startTime < this.DRIVER_RESPONSE_TIMEOUT_MS) {
      const offerStatus = await this.redis.get(offerKey);

      if (offerStatus === 'accepted') {
        await this.redis.del(offerKey);
        return true;
      }

      if (offerStatus === 'rejected' || offerStatus === null) {
        return false;
      }

      await this.sleep(500);
    }

    await this.redis.del(offerKey);
    this.gateway.notifyDriver(driver.id, 'ride_offer_expired', { rideId });
    return false;
  }

  async driverRespondToOffer(driverId: string, rideId: string, accepted: boolean): Promise<void> {
    const offerKey = `ride_offer:${rideId}:${driverId}`;
    const exists = await this.redis.get(offerKey);
    if (!exists) return;

    await this.redis.setex(offerKey, 5, accepted ? 'accepted' : 'rejected');

    if (!accepted) {
      await this.kafka.emit('driver.ride_rejected', { rideId, driverId, timestamp: new Date().toISOString() });
    }
  }

  private async checkRideStatus(rideId: string): Promise<boolean> {
    const result = await this.db.query<{ status: string }>(
      'SELECT status FROM rides WHERE id = $1',
      [rideId],
    );
    return result.rows[0]?.status === 'searching';
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
