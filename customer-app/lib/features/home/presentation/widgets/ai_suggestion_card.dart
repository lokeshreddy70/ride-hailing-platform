import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class AiSuggestionCard extends StatelessWidget {
  const AiSuggestionCard({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: PUSHAPKAColors.surfaceCard,
        borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
        border: Border.all(color: PUSHAPKAColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('AI journey suggestion', style: PUSHAPKATypography.titleMedium),
          const SizedBox(height: 8),
          Text('Going to the airport? Your best ride is a premium drone-assisted trip.', style: PUSHAPKATypography.bodyMedium),
        ],
      ),
    );
  }
}
