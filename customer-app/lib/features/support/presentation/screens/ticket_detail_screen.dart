import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class TicketDetailScreen extends StatelessWidget {
  final String ticketId;
  const TicketDetailScreen({super.key, required this.ticketId});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: Text('Ticket $ticketId')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Support ticket details', style: PUSHAPKATypography.headlineMedium),
            const SizedBox(height: 20),
            Text('We have received your request and assigned it to a support specialist.', style: PUSHAPKATypography.bodyMedium),
            const SizedBox(height: 16),
            Text('Ticket ID: $ticketId', style: PUSHAPKATypography.caption),
          ],
        ),
      ),
    );
  }
}
