export interface DriverMatch {
  driverId: string;
  etaSeconds: number;
  distanceMeters: number;
  vehicle: string;
  location: { lat: number; lng: number };
}

export function findNearestDriver(lat: number, lng: number): DriverMatch {
  return {
    driverId: 'driver_stub_1',
    etaSeconds: 180,
    distanceMeters: 1200,
    vehicle: 'Sedan',
    location: { lat: lat + 0.004, lng: lng - 0.003 }
  };
}
