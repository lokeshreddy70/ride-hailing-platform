import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class NearbyVehiclesWidget extends StatelessWidget {
  const NearbyVehiclesWidget({super.key});

  @override
  Widget build(BuildContext context) {
    final vehicles = [
      {'name': 'Pushapka One', 'eta': '2 min'},
      {'name': 'Road Glide', 'eta': '4 min'},
      {'name': 'Lucid Rider', 'eta': '6 min'},
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Nearby vehicles', style: PUSHAPKATypography.titleMedium),
        const SizedBox(height: 12),
        Column(
          children: vehicles
              .map(
                (vehicle) => Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: PUSHAPKAColors.surfaceCard,
                    borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(vehicle['name']!, style: PUSHAPKATypography.titleMedium),
                      Text(vehicle['eta']!, style: PUSHAPKATypography.bodyMedium),
                    ],
                  ),
                ),
              )
              .toList(),
        ),
      ],
    );
  }
}
