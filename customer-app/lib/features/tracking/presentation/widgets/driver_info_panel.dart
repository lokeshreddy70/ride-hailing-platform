import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class DriverInfoPanel extends StatelessWidget {
  final String driverName;
  final double rating;
  final String vehicleMake;
  final String vehicleModel;
  final String vehicleColor;
  final String plateNumber;
  final String? avatarUrl;
  final VoidCallback onCallDriver;
  final VoidCallback onMessageDriver;

  const DriverInfoPanel({
    super.key,
    required this.driverName,
    required this.rating,
    required this.vehicleMake,
    required this.vehicleModel,
    required this.vehicleColor,
    required this.plateNumber,
    this.avatarUrl,
    required this.onCallDriver,
    required this.onMessageDriver,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: PUSHAPKAColors.surfaceCard,
        borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
        border: Border.all(color: PUSHAPKAColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(driverName, style: PUSHAPKATypography.titleMedium),
          const SizedBox(height: 8),
          Text('Rating: ${rating.toStringAsFixed(1)} ⭐', style: PUSHAPKATypography.bodyMedium),
          const SizedBox(height: 8),
          Text('$vehicleMake • $vehicleModel • $vehicleColor', style: PUSHAPKATypography.bodyMedium),
          const SizedBox(height: 8),
          Text('Plate: $plateNumber', style: PUSHAPKATypography.caption),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: ElevatedButton(onPressed: onCallDriver, child: const Text('Call')),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton(onPressed: onMessageDriver, child: const Text('Message')),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
