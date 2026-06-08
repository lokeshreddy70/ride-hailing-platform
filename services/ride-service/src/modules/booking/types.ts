export type RideStatus =
  | 'searching'
  | 'driver_assigned'
  | 'driver_arriving'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'scheduled';

export interface PricingEstimate {
  vehicleCategory: string;
  distanceKm: number;
  durationMin: number;
  baseFare: number;
  distanceFare: number;
  timeFare: number;
  surgeMultiplier: number;
  bookingFee: number;
  nightSurcharge: number;
  promoDiscount: number;
  totalFare: number;
  currency: string;
  isSurging: boolean;
}

export interface Ride {
  id: string;
  customer_id: string;
  driver_id?: string;
  vehicle_id?: string;
  pricing_rule_id?: string;
  type: string;
  status: RideStatus;
  pickup_location: unknown;
  dropoff_location: unknown;
  pickup_address: string;
  dropoff_address: string;
  estimated_distance_km: number;
  estimated_duration_min: number;
  estimated_fare: number;
  base_fare: number;
  distance_fare: number;
  time_fare: number;
  surge_multiplier: number;
  booking_fee: number;
  night_surcharge: number;
  promo_discount: number;
  promo_code?: string;
  payment_method: string;
  otp: string;
  otp_verified?: boolean;
  is_scheduled: boolean;
  scheduled_at?: string;
  passenger_count: number;
  notes?: string;
  corporate_account_id?: string;
  cost_center?: string;
  trip_started_at?: string;
  trip_completed_at?: string;
  actual_distance_km?: number;
  actual_duration_min?: number;
  final_fare?: number;
  cancelled_at?: string;
  cancellation_reason?: string;
  cancelled_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DriverProfile {
  id: string;
  user_id: string;
  active_vehicle_id: string;
  is_online: boolean;
  status: string;
  acceptance_rate: number;
}
