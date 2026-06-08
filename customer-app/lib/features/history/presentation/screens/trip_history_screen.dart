import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/router/app_router.dart';
import '../../../../core/theme/app_theme.dart';

class TripHistoryScreen extends StatelessWidget {
  const TripHistoryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final rides = [
      {'id': 'R001', 'route': 'Airport → City Center', 'date': 'Today • 08:45 AM'},
      {'id': 'R002', 'route': 'Downtown → Hillside', 'date': 'Yesterday • 06:10 PM'},
    ];

    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Trip History')),
      body: ListView.separated(
        padding: const EdgeInsets.all(20),
        itemCount: rides.length,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final ride = rides[index];
          return ListTile(
            tileColor: PUSHAPKAColors.surfaceCard,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PUSHAPKARadius.xl)),
            title: Text(ride['route']!, style: PUSHAPKATypography.titleMedium),
            subtitle: Text(ride['date']!, style: PUSHAPKATypography.bodyMedium),
            onTap: () => context.go(AppRoutes.tripDetail.replaceAll(':rideId', ride['id']!)),
          );
        },
      ),
    );
  }
}
