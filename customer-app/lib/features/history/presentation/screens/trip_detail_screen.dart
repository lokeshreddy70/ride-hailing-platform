import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class TripDetailScreen extends StatelessWidget {
  final String rideId;
  const TripDetailScreen({super.key, required this.rideId});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: Text('Ride $rideId')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Ride details', style: PUSHAPKATypography.headlineMedium),
            const SizedBox(height: 16),
            Text('Route and driver information are available here once the ride is complete.', style: PUSHAPKATypography.bodyMedium),
          ],
        ),
      ),
    );
  }
}
