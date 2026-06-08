import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class SubscriptionScreen extends StatelessWidget {
  const SubscriptionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Subscription')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Join Pushapka Prime for membership benefits and ride credits.', style: PUSHAPKATypography.bodyLarge),
            const SizedBox(height: 24),
            Card(
              color: PUSHAPKAColors.surfaceCard,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PUSHAPKARadius.xl)),
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Prime Monthly', style: PUSHAPKATypography.titleMedium),
                    const SizedBox(height: 8),
                    Text('Unlimited premium ride offers, extra safety support, and faster booking.', style: PUSHAPKATypography.bodyMedium),
                    const SizedBox(height: 18),
                    ElevatedButton(onPressed: () {}, child: const Text('Subscribe now')),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
