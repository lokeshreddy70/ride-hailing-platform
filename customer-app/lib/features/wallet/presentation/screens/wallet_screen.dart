import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_theme.dart';

class WalletScreen extends StatelessWidget {
  const WalletScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Wallet')),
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
                  Text('Balance', style: PUSHAPKATypography.caption.copyWith(color: PUSHAPKAColors.textSecondary)),
                  const SizedBox(height: 8),
                  Text('\$109.45', style: PUSHAPKATypography.displaySmall.copyWith(color: PUSHAPKAColors.electricBlue)),
                  const SizedBox(height: 12),
                  Text('Ready for your next Pushapka ride.', style: PUSHAPKATypography.bodyMedium),
                ],
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => context.go(AppRoutes.topUp),
              child: const Text('Top up wallet'),
            ),
          ],
        ),
      ),
    );
  }
}
