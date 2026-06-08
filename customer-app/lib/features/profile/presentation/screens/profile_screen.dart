import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_theme.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Profile')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: PUSHAPKAColors.surfaceCard,
                borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
                border: Border.all(color: PUSHAPKAColors.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Aarya Khan', style: PUSHAPKATypography.headlineMedium),
                  const SizedBox(height: 6),
                  Text('Premium rider', style: PUSHAPKATypography.bodyMedium),
                ],
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => context.go(AppRoutes.editProfile),
              child: const Text('Edit profile'),
            ),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => context.go(AppRoutes.support),
              child: const Text('Contact support'),
            ),
          ],
        ),
      ),
    );
  }
}
