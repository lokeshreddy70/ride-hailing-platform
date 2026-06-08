import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../router/app_router.dart';
import '../../features/home/presentation/screens/home_screen.dart';

class MainShell extends StatefulWidget {
  final Widget child;
  const MainShell({super.key, required this.child});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  final List<_ShellDestination> _destinations = const [
    _ShellDestination(path: AppRoutes.home, icon: Icons.home_filled, label: 'Home'),
    _ShellDestination(path: AppRoutes.booking, icon: Icons.search_rounded, label: 'Book'),
    _ShellDestination(path: AppRoutes.wallet, icon: Icons.account_balance_wallet_rounded, label: 'Wallet'),
    _ShellDestination(path: AppRoutes.profile, icon: Icons.person_rounded, label: 'Profile'),
  ];

  int _currentIndex = 0;

  void _updateIndex(BuildContext context) {
    final location = GoRouterState.of(context).uri.toString();
    final index = _destinations.indexWhere((d) => location.startsWith(d.path));
    if (index != -1 && _currentIndex != index) {
      setState(() => _currentIndex = index);
    }
  }

  @override
  Widget build(BuildContext context) {
    _updateIndex(context);
    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      body: widget.child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (index) {
          final destination = _destinations[index];
          context.go(destination.path);
          setState(() => _currentIndex = index);
        },
        destinations: _destinations
            .map(
              (destination) => NavigationDestination(
                icon: Icon(destination.icon),
                selectedIcon: Icon(destination.icon),
                label: destination.label,
              ),
            )
            .toList(),
      ),
    );
  }
}

class _ShellDestination {
  final String path;
  final IconData icon;
  final String label;
  const _ShellDestination({required this.path, required this.icon, required this.label});
}
