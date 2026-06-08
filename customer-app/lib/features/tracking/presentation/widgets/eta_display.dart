import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class EtaDisplay extends StatelessWidget {
  final int etaMinutes;
  final String status;

  const EtaDisplay({super.key, required this.etaMinutes, required this.status});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: PUSHAPKAColors.surfaceCard,
        borderRadius: BorderRadius.circular(PUSHAPKARadius.full),
        border: Border.all(color: PUSHAPKAColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Text(status.replaceAll('_', ' '), style: PUSHAPKATypography.caption),
          Text('$etaMinutes min', style: PUSHAPKATypography.titleMedium),
        ],
      ),
    );
  }
}
