export function useDashboardMetrics() {
  const metrics = {
    activeRides: 24,
    activeRidesChange: 12,
    onlineDrivers: 210,
    driverChange: 8,
    todayRevenue: 18650,
    revenueChange: 9,
    safetyScore: 95,
    safetyChange: 2,
    avgWaitMin: 4,
    totalTrips: 1286,
    newUsers: 42,
    hourlyRevenue: [
      { hour: '6am', amount: 2200 },
      { hour: '9am', amount: 4200 },
      { hour: '12pm', amount: 5300 },
      { hour: '3pm', amount: 4700 },
      { hour: '6pm', amount: 6100 },
    ],
    ridesByCategory: [
      { category: 'Ride', count: 68 },
      { category: 'Delivery', count: 32 },
      { category: 'Self-Drive', count: 18 },
      { category: 'Rental', count: 12 },
    ],
  };

  return { metrics, isLoading: false };
}

export function useRealtimeRides() {
  const rides = [
    { id: 'ride-1', status: 'on-trip', origin: 'MG Road', destination: 'Banashankari' },
    { id: 'ride-2', status: 'available', origin: 'Indiranagar', destination: 'Hebbal' },
  ];

  return { rides };
}

export function useSafetyAlerts() {
  const alerts = [
    {
      id: 'alert-1',
      title: 'High driver speed',
      description: 'Alert generated for Route 4',
      severity: 'warning',
      status: 'open',
      alertType: 'speed_violation',
      rideId: 'R-4231',
      driverId: 'D-202',
      triggeredAt: '10 minutes ago',
      aiConfidence: 0.87,
      address: 'Banashankari',
      contactsNotified: ['Ops Team'],
    },
    {
      id: 'alert-2',
      title: 'Road closure near Yelahanka',
      description: 'Traffic disruption reported',
      severity: 'critical',
      status: 'acknowledged',
      alertType: 'route_deviation',
      rideId: 'R-4199',
      driverId: 'D-198',
      triggeredAt: '24 minutes ago',
      aiConfidence: 0.91,
      address: 'Yelahanka',
      contactsNotified: ['Dispatch Team'],
    },
  ];

  const resolveAlert = (alertId: string) => {
    console.log(`Resolved alert ${alertId}`);
  };

  const escalateAlert = (alertId: string) => {
    console.log(`Escalated alert ${alertId}`);
  };

  return { alerts, resolveAlert, escalateAlert };
}
