import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class QuickActionGrid extends StatelessWidget {
  const QuickActionGrid({super.key});

  @override
  Widget build(BuildContext context) {
    final actions = [
      {'label': 'Ride', 'icon': Icons.directions_car_rounded},
      {'label': 'Self-drive', 'icon': Icons.car_rental_rounded},
      {'label': 'Packages', 'icon': Icons.package_rounded},
      {'label': 'Safety', 'icon': Icons.shield_rounded},
    ];

    return GridView.builder(
      physics: const NeverScrollableScrollPhysics(),
      shrinkWrap: true,
      itemCount: actions.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        childAspectRatio: 2.2,
      ),
      itemBuilder: (context, index) {
        final action = actions[index];
        return Container(
          decoration: BoxDecoration(
            color: PUSHAPKAColors.surfaceCard,
            borderRadius: BorderRadius.circular(PUSHAPKARadius.lg),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(action['icon'] as IconData, color: PUSHAPKAColors.electricBlue),
              const SizedBox(width: 8),
              Text(action['label'] as String, style: PUSHAPKATypography.bodyMedium),
            ],
          ),
        );
      },
    );
  }
}
