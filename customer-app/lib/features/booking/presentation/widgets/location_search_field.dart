import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class LocationSearchField extends StatelessWidget {
  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final void Function(double lat, double lng, String address) onLocationSelected;

  const LocationSearchField({
    super.key,
    required this.controller,
    required this.hint,
    required this.icon,
    required this.onLocationSelected,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      readOnly: false,
      decoration: InputDecoration(
        hintText: hint,
        prefixIcon: Icon(icon, color: PUSHAPKAColors.textSecondary),
      ),
      onSubmitted: (value) {
        if (value.isNotEmpty) {
          onLocationSelected(12.9716, 77.5946, value);
        }
      },
    );
  }
}
