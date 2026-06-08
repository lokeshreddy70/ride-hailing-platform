import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../bloc/booking_bloc.dart';

class VehicleCategorySelector extends StatelessWidget {
  final String? selectedCategory;
  final List<FareEstimate>? estimates;
  final void Function(String category) onCategorySelected;

  const VehicleCategorySelector({
    super.key,
    required this.selectedCategory,
    required this.estimates,
    required this.onCategorySelected,
  });

  @override
  Widget build(BuildContext context) {
    final categories = ['standard', 'premium', 'xl'];
    return Column(
      children: categories.map((category) {
        final isSelected = category == selectedCategory;
        final estimate = estimates?.firstWhere(
          (item) => item.category == category,
          orElse: () => FareEstimate(category: category, price: 0, eta: '—'),
        );
        return GestureDetector(
          onTap: () => onCategorySelected(category),
          child: Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: isSelected ? PUSHAPKAColors.electricBlue.withOpacity(0.12) : PUSHAPKAColors.surfaceCard,
              borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
              border: Border.all(color: isSelected ? PUSHAPKAColors.electricBlue : PUSHAPKAColors.border),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(category.toUpperCase(), style: PUSHAPKATypography.titleMedium),
                Text('\$${estimate?.price.toStringAsFixed(2)} • ${estimate?.eta}', style: PUSHAPKATypography.bodyMedium),
              ],
            ),
          ),
        );
      }).toList(),
    );
  }
}
