export interface User {
  id: string;
  phone: string;
  name?: string;
  email?: string;
}

export interface Driver extends User {
  vehicleId?: string;
  verified: boolean;
}

export interface Trip {
  id: string;
  riderId: string;
  driverId?: string;
  pickup: { lat: number; lng: number; label?: string };
  drop: { lat: number; lng: number; label?: string };
  status: 'requested' | 'matched' | 'started' | 'completed' | 'cancelled';
}
