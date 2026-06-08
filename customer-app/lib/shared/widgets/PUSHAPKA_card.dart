import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';

class PUSHAPKAcard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;

  const PUSHAPKAcard({super.key, required this.child, this.padding = const EdgeInsets.all(16)});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: PUSHAPKAColors.surfaceCard,
        borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
        border: Border.all(color: PUSHAPKAColors.border),
      ),
      child: child,
    );
  }
}
