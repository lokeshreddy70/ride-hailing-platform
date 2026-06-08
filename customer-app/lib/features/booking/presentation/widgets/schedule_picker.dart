import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class SchedulePicker extends StatelessWidget {
  final void Function(DateTime dateTime) onScheduleSelected;

  const SchedulePicker({super.key, required this.onScheduleSelected});

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: _ScheduleOption(
                label: 'In 30 min',
                onTap: () => onScheduleSelected(now.add(const Duration(minutes: 30))),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _ScheduleOption(
                label: 'In 1 hr',
                onTap: () => onScheduleSelected(now.add(const Duration(hours: 1))),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _ScheduleOption extends StatelessWidget {
  final String label;
  final VoidCallback onTap;

  const _ScheduleOption({required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: PUSHAPKAColors.surfaceCard,
          borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
          border: Border.all(color: PUSHAPKAColors.border),
        ),
        child: Center(
          child: Text(label, style: PUSHAPKATypography.titleMedium),
        ),
      ),
    );
  }
}
