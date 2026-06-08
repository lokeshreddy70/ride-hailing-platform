import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class SosButton extends StatelessWidget {
  final String rideId;

  const SosButton({super.key, required this.rideId});

  @override
  Widget build(BuildContext context) {
    return ElevatedButton.icon(
      style: ElevatedButton.styleFrom(
        backgroundColor: PUSHAPKAColors.error,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PUSHAPKARadius.full)),
      ),
      onPressed: () {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Emergency services alerted.')));
      },
      icon: const Icon(Icons.warning_amber_rounded),
      label: const Text('SOS'),
    );
  }
}
