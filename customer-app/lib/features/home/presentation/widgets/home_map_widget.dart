import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class HomeMapWidget extends StatelessWidget {
  const HomeMapWidget({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        gradient: PUSHAPKAColors.surfaceGradient,
      ),
      child: const Center(
        child: Icon(Icons.map_rounded, size: 120, color: Colors.white24),
      ),
    );
  }
}
