import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class SelfDriveBookingScreen extends StatelessWidget {
  final String vehicleId;
  const SelfDriveBookingScreen({super.key, required this.vehicleId});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: Text('Book $vehicleId')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Reserve this vehicle for your next trip.', style: PUSHAPKATypography.bodyLarge),
            const SizedBox(height: 24),
            ElevatedButton(onPressed: () {}, child: const Text('Confirm reservation')),
          ],
        ),
      ),
    );
  }
}
