import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { RedisService } from '../../redis/redis.service';
import type { PricingEstimate } from '../booking/types';

interface PricingRule {
  id: string;
  vehicleCategory: string;
  baseFare: number;
  perKmRate: number;
  perMinuteRate: number;
  minimumFare: number;
  bookingFee: number;
  surgeMultiplier: number;
  nightSurchargePercent: number;
  nightStartHour: number;
  nightEndHour: number;
  peakHours: Array<{ startHour: number; endHour: number; multiplier: number }>;
}

interface FareInput {
  pickupLat: number;
  pickupLng: number;
  dropoffLat: number;
  dropoffLng: number;
  vehicleCategory: string;
  cityId?: string;
  promoCode?: string;
  scheduledAt?: string;
}

@Injectable()
export class PricingService {
  private readonly EARTH_RADIUS_KM = 6371;
  private readonly SURGE_CACHE_TTL = 60;

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  async estimateMultiple(dto: {
    pickupLat: number;
    pickupLng: number;
    dropoffLat: number;
    dropoffLng: number;
    vehicleCategory?: string;
    cityId?: string;
  }): Promise<PricingEstimate[]> {
    const categories = dto.vehicleCategory
      ? [dto.vehicleCategory]
      : ['standard', 'premium', 'luxury', 'ev', 'bike', 'suv'];

    const estimates = await Promise.all(
      categories.map((cat) =>
        this.calculateFareForCategory(cat, dto).catch(() => null),
      ),
    );

    return estimates.filter(Boolean) as PricingEstimate[];
  }

  async calculateFare(rule: PricingRule | null, dto: FareInput): Promise<PricingEstimate> {
    if (!rule) throw new NotFoundException('Pricing rule not found for this category');

    const distanceKm = this.haversineDistance(dto.pickupLat, dto.pickupLng, dto.dropoffLat, dto.dropoffLng);
    const durationMin = this.estimateDuration(distanceKm, dto.vehicleCategory);

    return this.computeFare(rule, distanceKm, durationMin, dto.promoCode);
  }

  async calculateActualFare(
    rule: PricingRule | null,
    params: { distanceKm: number; durationMin: number; surgeMultiplier: number; promoDiscount: number },
  ): Promise<number> {
    if (!rule) return 0;

    const distanceFare = params.distanceKm * rule.perKmRate;
    const timeFare = params.durationMin * rule.perMinuteRate;
    const subtotal = (rule.baseFare + distanceFare + timeFare) * params.surgeMultiplier;
    const total = Math.max(subtotal - params.promoDiscount + rule.bookingFee, rule.minimumFare);
    return Math.round(total * 100) / 100;
  }

  async getActiveRule(vehicleCategory: string, cityId?: string): Promise<PricingRule | null> {
    const cacheKey = `pricing:${vehicleCategory}:${cityId ?? 'default'}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const result = await this.db.query<any>(
      `SELECT * FROM pricing_rules
       WHERE vehicle_category = $1
         AND is_active = true
         AND (city_id = $2 OR city_id IS NULL)
         AND (effective_until IS NULL OR effective_until > NOW())
       ORDER BY city_id NULLS LAST
       LIMIT 1`,
      [vehicleCategory, cityId ?? null],
    );

    if (!result.rows[0]) return null;

    const rule = this.mapRule(result.rows[0]);
    await this.redis.setex(cacheKey, 300, JSON.stringify(rule));
    return rule;
  }

  async getRuleById(ruleId: string): Promise<PricingRule | null> {
    if (!ruleId) return null;
    const result = await this.db.query('SELECT * FROM pricing_rules WHERE id = $1', [ruleId]);
    return result.rows[0] ? this.mapRule(result.rows[0]) : null;
  }

  async getCurrentSurge(lat: number, lng: number, vehicleCategory: string): Promise<number> {
    const cacheKey = `surge:${vehicleCategory}:${Math.round(lat * 100)}:${Math.round(lng * 100)}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return parseFloat(cached);

    const availableDrivers = await this.db.query<{ count: string }>(
      `SELECT COUNT(*) FROM driver_profiles dp
       JOIN vehicles v ON v.id = dp.active_vehicle_id
       WHERE dp.is_online = true AND dp.status = 'available'
         AND $1 = ANY(v.category::text[])
         AND ST_DWithin(dp.current_location::geography, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography, 5000)`,
      [vehicleCategory, lng, lat],
    );

    const driverCount = parseInt(availableDrivers.rows[0].count);
    const surge = this.calculateSurgeMultiplier(driverCount);
    await this.redis.setex(cacheKey, this.SURGE_CACHE_TTL, surge.toString());

    return surge;
  }

  private async calculateFareForCategory(category: string, dto: any): Promise<PricingEstimate | null> {
    const rule = await this.getActiveRule(category, dto.cityId);
    if (!rule) return null;

    const distanceKm = this.haversineDistance(dto.pickupLat, dto.pickupLng, dto.dropoffLat, dto.dropoffLng);
    const durationMin = this.estimateDuration(distanceKm, category);
    return this.computeFare(rule, distanceKm, durationMin, undefined, category);
  }

  private async computeFare(
    rule: PricingRule,
    distanceKm: number,
    durationMin: number,
    promoCode?: string,
    categoryOverride?: string,
  ): Promise<PricingEstimate> {
    const now = new Date();
    const hour = now.getHours();

    let surgeMultiplier = rule.surgeMultiplier;

    for (const peak of rule.peakHours) {
      if (hour >= peak.startHour && hour < peak.endHour) {
        surgeMultiplier = Math.max(surgeMultiplier, peak.multiplier);
        break;
      }
    }

    const isNight = hour >= rule.nightStartHour || hour < rule.nightEndHour;
    const nightSurcharge = isNight ? (rule.baseFare * rule.nightSurchargePercent) / 100 : 0;

    const baseFare = rule.baseFare;
    const distanceFare = distanceKm * rule.perKmRate;
    const timeFare = durationMin * rule.perMinuteRate;
    const subtotal = (baseFare + distanceFare + timeFare) * surgeMultiplier;

    let promoDiscount = 0;
    if (promoCode) {
      promoDiscount = await this.applyPromo(promoCode, subtotal);
    }

    const totalFare = Math.max(subtotal + nightSurcharge + rule.bookingFee - promoDiscount, rule.minimumFare);

    return {
      vehicleCategory: categoryOverride ?? rule.vehicleCategory,
      distanceKm: Math.round(distanceKm * 100) / 100,
      durationMin: Math.round(durationMin),
      baseFare,
      distanceFare: Math.round(distanceFare * 100) / 100,
      timeFare: Math.round(timeFare * 100) / 100,
      surgeMultiplier,
      bookingFee: rule.bookingFee,
      nightSurcharge: Math.round(nightSurcharge * 100) / 100,
      promoDiscount: Math.round(promoDiscount * 100) / 100,
      totalFare: Math.round(totalFare * 100) / 100,
      currency: 'INR',
      isSurging: surgeMultiplier > 1,
    };
  }

  private async applyPromo(code: string, subtotal: number): Promise<number> {
    const promo = await this.db.query<{
      discount_type: string;
      discount_value: number;
      max_discount: number;
      min_ride_value: number;
    }>(
      `SELECT * FROM promo_codes WHERE code = $1 AND is_active = true
       AND (valid_until IS NULL OR valid_until > NOW())
       LIMIT 1`,
      [code],
    );

    if (!promo.rows[0]) return 0;
    const p = promo.rows[0];

    if (p.min_ride_value && subtotal < p.min_ride_value) return 0;

    let discount = p.discount_type === 'percentage' ? (subtotal * p.discount_value) / 100 : p.discount_value;

    if (p.max_discount) discount = Math.min(discount, p.max_discount);
    return discount;
  }

  private calculateSurgeMultiplier(availableDrivers: number): number {
    if (availableDrivers === 0) return 2.5;
    if (availableDrivers <= 2) return 2.0;
    if (availableDrivers <= 5) return 1.5;
    if (availableDrivers <= 10) return 1.2;
    return 1.0;
  }

  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return this.EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private toRad(deg: number): number {
    return (deg * Math.PI) / 180;
  }

  private estimateDuration(distanceKm: number, category: string): number {
    const avgSpeedKmh: Record<string, number> = {
      bike: 25,
      ev_scooter: 20,
      standard: 30,
      premium: 35,
      luxury: 35,
      ev: 35,
      suv: 30,
    };
    const speed = avgSpeedKmh[category] ?? 30;
    return Math.ceil((distanceKm / speed) * 60);
  }

  private mapRule(row: any): PricingRule {
    return {
      id: row.id,
      vehicleCategory: row.vehicle_category,
      baseFare: parseFloat(row.base_fare),
      perKmRate: parseFloat(row.per_km_rate),
      perMinuteRate: parseFloat(row.per_minute_rate),
      minimumFare: parseFloat(row.minimum_fare),
      bookingFee: parseFloat(row.booking_fee),
      surgeMultiplier: parseFloat(row.surge_multiplier),
      nightSurchargePercent: parseFloat(row.night_surcharge_percent),
      nightStartHour: row.night_start_hour,
      nightEndHour: row.night_end_hour,
      peakHours: row.peak_hours ?? [],
    };
  }
}
