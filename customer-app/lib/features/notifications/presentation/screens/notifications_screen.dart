import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/theme/app_theme.dart';
import '../bloc/notification_bloc.dart';

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Notifications')),
      body: BlocBuilder<NotificationBloc, NotificationState>(
        builder: (context, state) {
          if (state is NotificationLoaded && state.notifications.isNotEmpty) {
            return ListView.separated(
              padding: const EdgeInsets.all(20),
              itemCount: state.notifications.length,
              separatorBuilder: (_, __) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final item = state.notifications[index];
                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: PUSHAPKAColors.surfaceCard,
                    borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(item.title, style: PUSHAPKATypography.titleMedium),
                      const SizedBox(height: 8),
                      Text(item.body, style: PUSHAPKATypography.bodyMedium),
                      const SizedBox(height: 8),
                      Text(item.createdAt.toLocal().toString(), style: PUSHAPKATypography.caption),
                    ],
                  ),
                );
              },
            );
          }
          return Center(
            child: Text('No notifications yet.', style: PUSHAPKATypography.bodyLarge),
          );
        },
      ),
    );
  }
}
