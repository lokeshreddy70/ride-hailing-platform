import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/router/app_router.dart';
import '../../../../shared/widgets/PUSHAPKA_card.dart';
import '../../../../shared/widgets/PUSHAPKA_bottom_sheet.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../widgets/home_map_widget.dart';
import '../widgets/ai_suggestion_card.dart';
import '../widgets/quick_action_grid.dart';
import '../widgets/nearby_vehicles_widget.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with TickerProviderStateMixin {
  late AnimationController _pulseController;
  bool _isSearchExpanded = false;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      body: Stack(
        children: [
          // Full-screen map background
          const HomeMapWidget(),

          // Top overlay gradient
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            height: 200,
            child: Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [PUSHAPKAColors.darkVoid, Colors.transparent],
                ),
              ),
            ),
          ),

          // Top bar
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              child: Row(
                children: [
                  _buildGreetingCard(),
                  const Spacer(),
                  _buildNotificationButton(),
                ],
              ),
            ).animate().fadeIn(duration: 600.ms).slideY(begin: -0.3, end: 0),
          ),

          // Bottom sheet — main booking interface
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: _buildBottomInterface(),
          ),
        ],
      ),
    );
  }

  Widget _buildGreetingCard() {
    return BlocBuilder<AuthBloc, AuthState>(
      builder: (context, state) {
        final firstName = state is AuthAuthenticated ? state.user.firstName : 'Traveler';
        return GestureDetector(
          onTap: () => context.push(AppRoutes.profile),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: BoxDecoration(
              color: PUSHAPKAColors.glassSurface,
              borderRadius: BorderRadius.circular(PUSHAPKARadius.full),
              border: Border.all(color: PUSHAPKAColors.border),
              boxShadow: [
                BoxShadow(
                  color: PUSHAPKAColors.electricBlue.withOpacity(0.1),
                  blurRadius: 20,
                  spreadRadius: 0,
                ),
              ],
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    gradient: PUSHAPKAColors.primaryGradient,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.person_rounded, size: 18, color: Colors.white),
                ),
                const SizedBox(width: 10),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      _getTimeGreeting(),
                      style: PUSHAPKATypography.caption,
                    ),
                    Text(
                      firstName,
                      style: PUSHAPKATypography.titleMedium,
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildNotificationButton() {
    return Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        color: PUSHAPKAColors.glassSurface,
        borderRadius: BorderRadius.circular(PUSHAPKARadius.md),
        border: Border.all(color: PUSHAPKAColors.border),
      ),
      child: Stack(
        children: [
          const Center(child: Icon(Icons.notifications_rounded, color: PUSHAPKAColors.textPrimary, size: 24)),
          Positioned(
            top: 8,
            right: 8,
            child: Container(
              width: 8,
              height: 8,
              decoration: const BoxDecoration(
                color: PUSHAPKAColors.error,
                shape: BoxShape.circle,
              ),
            ),
          ),
        ],
      ),
    ).animate().scale(delay: 400.ms, duration: 400.ms, curve: Curves.elasticOut);
  }

  Widget _buildBottomInterface() {
    return Container(
      decoration: const BoxDecoration(
        color: PUSHAPKAColors.surfaceDark,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        border: Border(
          top: BorderSide(color: PUSHAPKAColors.border),
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const SizedBox(height: 8),
          Container(
            width: 36,
            height: 4,
            decoration: BoxDecoration(
              color: PUSHAPKAColors.border,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          const SizedBox(height: 20),

          // Where to? search bar
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: _buildSearchBar(),
          ),

          const SizedBox(height: 20),

          // Quick actions
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: const QuickActionGrid(),
          ),

          const SizedBox(height: 20),

          // AI Suggestions
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 20),
            child: AiSuggestionCard(),
          ),

          const SizedBox(height: 20),

          // Nearby Vehicles
          const NearbyVehiclesWidget(),

          const SizedBox(height: 32),
        ],
      ),
    ).animate().slideY(begin: 0.3, end: 0, duration: 600.ms, curve: Curves.easeOutCubic);
  }

  Widget _buildSearchBar() {
    return GestureDetector(
      onTap: () => context.push(AppRoutes.booking),
      child: Container(
        height: 56,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        decoration: BoxDecoration(
          color: PUSHAPKAColors.surfaceCard,
          borderRadius: BorderRadius.circular(PUSHAPKARadius.lg),
          border: Border.all(color: PUSHAPKAColors.border),
        ),
        child: Row(
          children: [
            AnimatedBuilder(
              animation: _pulseController,
              builder: (context, child) => Container(
                width: 10,
                height: 10,
                decoration: BoxDecoration(
                  color: PUSHAPKAColors.neonGreen,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: PUSHAPKAColors.neonGreen.withOpacity(0.3 + _pulseController.value * 0.4),
                      blurRadius: 8 + _pulseController.value * 6,
                      spreadRadius: 0,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 14),
            Text(
              'Where to?',
              style: PUSHAPKATypography.bodyLarge.copyWith(color: PUSHAPKAColors.textTertiary),
            ),
            const Spacer(),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: PUSHAPKAColors.electricBlue.withOpacity(0.1),
                borderRadius: BorderRadius.circular(PUSHAPKARadius.sm),
                border: Border.all(color: PUSHAPKAColors.electricBlue.withOpacity(0.3)),
              ),
              child: Text('Now', style: PUSHAPKATypography.labelMedium.copyWith(color: PUSHAPKAColors.electricBlue)),
            ),
          ],
        ),
      ),
    );
  }

  String _getTimeGreeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning,';
    if (hour < 17) return 'Good afternoon,';
    return 'Good evening,';
  }
}

