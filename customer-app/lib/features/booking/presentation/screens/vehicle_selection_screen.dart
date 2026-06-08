import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_theme.dart';

class VehicleSelectionScreen extends StatelessWidget {
  const VehicleSelectionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final vehicles = [
      {'category': 'Standard', 'eta': '5 min'},
      {'category': 'Premium', 'eta': '3 min'},
      {'category': 'XL', 'eta': '7 min'},
    ];

    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Select vehicle')),
      body: ListView.separated(
        padding: const EdgeInsets.all(20),
        itemCount: vehicles.length,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final vehicle = vehicles[index];
          return ListTile(
            tileColor: PUSHAPKAColors.surfaceCard,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PUSHAPKARadius.xl)),
            title: Text(vehicle['category']!, style: PUSHAPKATypography.titleMedium),
            subtitle: Text('ETA ${vehicle['eta']}', style: PUSHAPKATypography.bodyMedium),
            trailing: ElevatedButton(
              onPressed: () => context.go(AppRoutes.rideTracking.replaceAll(':rideId', 'ride-${index + 1}')),
              child: const Text('Choose'),
            ),
          );
        },
      ),
    );
  }
}
