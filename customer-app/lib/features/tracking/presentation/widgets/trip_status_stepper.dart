import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class TripStatusStepper extends StatelessWidget {
  final String status;

  const TripStatusStepper({super.key, required this.status});

  @override
  Widget build(BuildContext context) {
    final statuses = ['searching', 'driver_assigned', 'driver_arriving', 'in_progress', 'completed'];
    final index = statuses.indexOf(status).clamp(0, statuses.length - 1);

    return Column(
      children: [
        Text('Ride status', style: PUSHAPKATypography.titleMedium),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: statuses.map((item) {
            final active = statuses.indexOf(item) <= index;
            return Column(
              children: [
                CircleAvatar(
                  radius: 12,
                  backgroundColor: active ? PUSHAPKAColors.electricBlue : PUSHAPKAColors.surfaceDark,
                ),
                const SizedBox(height: 6),
                Text(item.replaceAll('_', ' '), style: PUSHAPKATypography.caption.copyWith(color: active ? PUSHAPKAColors.textPrimary : PUSHAPKAColors.textTertiary)),
              ],
            );
          }).toList(),
        ),
      ],
    );
  }
}
