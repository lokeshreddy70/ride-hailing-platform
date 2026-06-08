import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_theme.dart';

class SelfDriveBrowseScreen extends StatelessWidget {
  const SelfDriveBrowseScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final vehicles = [
      {'id': 'V001', 'title': 'Tesla Model 3', 'subtitle': 'Premium electric sedan'},
      {'id': 'V002', 'title': 'Nissan Leaf', 'subtitle': 'Compact city cruiser'},
    ];

    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Self-Drive')),
      body: ListView.separated(
        padding: const EdgeInsets.all(20),
        itemCount: vehicles.length,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final vehicle = vehicles[index];
          return ListTile(
            tileColor: PUSHAPKAColors.surfaceCard,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PUSHAPKARadius.xl)),
            title: Text(vehicle['title']!, style: PUSHAPKATypography.titleMedium),
            subtitle: Text(vehicle['subtitle']!, style: PUSHAPKATypography.bodyMedium),
            onTap: () => context.go(AppRoutes.vehicleDetail.replaceAll(':vehicleId', vehicle['id']!)),
          );
        },
      ),
    );
  }
}
