import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';

class TrustedContactsScreen extends StatelessWidget {
  const TrustedContactsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final contacts = [
      {'name': 'Mira Patel', 'relation': 'Friend'},
      {'name': 'Amit Desai', 'relation': 'Sibling'},
    ];

    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: AppBar(backgroundColor: Colors.transparent, title: const Text('Trusted Contacts')),
      body: ListView.separated(
        padding: const EdgeInsets.all(20),
        itemCount: contacts.length,
        separatorBuilder: (_, __) => const SizedBox(height: 12),
        itemBuilder: (context, index) {
          final contact = contacts[index];
          return ListTile(
            tileColor: PUSHAPKAColors.surfaceCard,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(PUSHAPKARadius.xl)),
            title: Text(contact['name']!, style: PUSHAPKATypography.titleMedium),
            subtitle: Text(contact['relation']!, style: PUSHAPKATypography.bodyMedium),
          );
        },
      ),
    );
  }
}
