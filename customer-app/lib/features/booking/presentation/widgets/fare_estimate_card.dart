import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../bloc/booking_bloc.dart';

class FareEstimateCard extends StatelessWidget {
  final FareEstimate estimate;

  const FareEstimateCard({super.key, required this.estimate});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: PUSHAPKAColors.surfaceCard,
        borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
        border: Border.all(color: PUSHAPKAColors.border),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(estimate.category.toUpperCase(), style: PUSHAPKATypography.titleMedium),
              const SizedBox(height: 6),
              Text('${estimate.eta} arrival', style: PUSHAPKATypography.bodyMedium),
            ],
          ),
          Text('\$${estimate.price.toStringAsFixed(2)}', style: PUSHAPKATypography.titleMedium.copyWith(color: PUSHAPKAColors.electricBlue)),
        ],
      ),
    );
  }
}
