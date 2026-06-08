import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/router/app_router.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> with TickerProviderStateMixin {
  final PageController _pageController = PageController();
  int _currentPage = 0;
  late AnimationController _bgController;

  final List<_OnboardingPage> _pages = [
    _OnboardingPage(
      tag: 'AI MOBILITY OS',
      title: 'The Future\nMoves With\nYou',
      description: 'Experience the world\'s first AI-powered mobility operating system. Every ride, reimagined.',
      accentColor: PUSHAPKAColors.electricBlue,
      icon: Icons.electric_bolt_rounded,
    ),
    _OnboardingPage(
      tag: 'SILENT AI SAFETY',
      title: 'Always\nWatching.\nAlways Safe.',
      description: 'Our silent AI monitors every trip — detecting crashes, distress signals, route deviations in real-time.',
      accentColor: PUSHAPKAColors.neonGreen,
      icon: Icons.shield_rounded,
    ),
    _OnboardingPage(
      tag: 'SELF-DRIVE',
      title: 'Your Car,\nUnlocked\nInstantly.',
      description: 'Browse, verify, unlock and drive premium vehicles without a single key. Pure digital freedom.',
      accentColor: PUSHAPKAColors.neonCyan,
      icon: Icons.car_rental_rounded,
    ),
    _OnboardingPage(
      tag: 'PREDICTIVE AI',
      title: 'PUSHAPKA\nKnows Your\nJourney.',
      description: 'Our AI learns your commute patterns and proactively suggests rides before you even think to book.',
      accentColor: PUSHAPKAColors.electricViolet,
      icon: Icons.auto_awesome_rounded,
    ),
  ];

  @override
  void initState() {
    super.initState();
    _bgController = AnimationController(vsync: this, duration: const Duration(seconds: 8))..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pageController.dispose();
    _bgController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      body: Stack(
        children: [
          // Animated gradient background
          _buildAnimatedBackground(),

          // Content
          Column(
            children: [
              // Logo
              SafeArea(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 20),
                  child: Row(
                    children: [
                      _buildLogo(),
                      const Spacer(),
                      TextButton(
                        onPressed: () => context.go(AppRoutes.login),
                        child: Text(
                          'Skip',
                          style: PUSHAPKATypography.labelMedium.copyWith(color: PUSHAPKAColors.textSecondary),
                        ),
                      ),
                    ],
                  ),
                ),
              ).animate().fadeIn(duration: 800.ms),

              // Pages
              Expanded(
                child: PageView.builder(
                  controller: _pageController,
                  onPageChanged: (i) => setState(() => _currentPage = i),
                  itemCount: _pages.length,
                  itemBuilder: (ctx, i) => _buildPage(_pages[i]),
                ),
              ),

              // Bottom controls
              _buildBottomControls(),
              const SizedBox(height: 48),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildAnimatedBackground() {
    return AnimatedBuilder(
      animation: _bgController,
      builder: (context, child) {
        return Stack(
          children: [
            // Main gradient
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [PUSHAPKAColors.darkVoid, Color(0xFF0A0A25)],
                ),
              ),
            ),
            // Orbs
            _buildOrb(
              Offset(
                MediaQuery.of(context).size.width * (0.2 + _bgController.value * 0.3),
                MediaQuery.of(context).size.height * (0.1 + _bgController.value * 0.2),
              ),
              PUSHAPKAColors.electricBlue.withOpacity(0.08),
              200,
            ),
            _buildOrb(
              Offset(
                MediaQuery.of(context).size.width * (0.7 - _bgController.value * 0.2),
                MediaQuery.of(context).size.height * (0.6 + _bgController.value * 0.15),
              ),
              PUSHAPKAColors.electricViolet.withOpacity(0.06),
              250,
            ),
            _buildOrb(
              Offset(
                MediaQuery.of(context).size.width * (0.5 + sin(_bgController.value * pi) * 0.2),
                MediaQuery.of(context).size.height * 0.4,
              ),
              PUSHAPKAColors.neonCyan.withOpacity(0.04),
              180,
            ),
          ],
        );
      },
    );
  }

  Widget _buildOrb(Offset position, Color color, double radius) {
    return Positioned(
      left: position.dx - radius / 2,
      top: position.dy - radius / 2,
      child: Container(
        width: radius,
        height: radius,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: RadialGradient(colors: [color, Colors.transparent]),
        ),
      ),
    );
  }

  Widget _buildLogo() {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            gradient: PUSHAPKAColors.primaryGradient,
            borderRadius: BorderRadius.circular(10),
          ),
          child: const Center(
            child: Text('N', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w900)),
          ),
        ),
        const SizedBox(width: 10),
        const Text(
          'PUSHAPKA',
          style: TextStyle(
            color: PUSHAPKAColors.textPrimary,
            fontSize: 20,
            fontWeight: FontWeight.w800,
            letterSpacing: 2,
          ),
        ),
      ],
    );
  }

  Widget _buildPage(_OnboardingPage page) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 28),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Icon badge
          Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              color: page.accentColor.withOpacity(0.12),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: page.accentColor.withOpacity(0.3)),
            ),
            child: Icon(page.icon, color: page.accentColor, size: 36),
          ).animate(key: ValueKey(page.tag)).scale(duration: 500.ms, curve: Curves.elasticOut),

          const SizedBox(height: 24),

          // Tag
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
            decoration: BoxDecoration(
              color: page.accentColor.withOpacity(0.1),
              borderRadius: BorderRadius.circular(PUSHAPKARadius.full),
              border: Border.all(color: page.accentColor.withOpacity(0.3)),
            ),
            child: Text(
              page.tag,
              style: PUSHAPKATypography.caption.copyWith(
                color: page.accentColor,
                letterSpacing: 1.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ).animate(key: ValueKey('${page.tag}_tag')).fadeIn(duration: 400.ms),

          const SizedBox(height: 20),

          // Title
          Text(
            page.title,
            style: PUSHAPKATypography.displayMedium.copyWith(height: 1.05),
          ).animate(key: ValueKey('${page.tag}_title')).fadeIn(delay: 100.ms).slideX(begin: -0.1),

          const SizedBox(height: 20),

          // Description
          Text(
            page.description,
            style: PUSHAPKATypography.bodyLarge,
          ).animate(key: ValueKey('${page.tag}_desc')).fadeIn(delay: 200.ms),
        ],
      ),
    );
  }

  Widget _buildBottomControls() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 28),
      child: Column(
        children: [
          // Page indicators
          Row(
            children: List.generate(
              _pages.length,
              (i) => AnimatedContainer(
                duration: const Duration(milliseconds: 300),
                margin: const EdgeInsets.only(right: 8),
                width: i == _currentPage ? 28 : 8,
                height: 8,
                decoration: BoxDecoration(
                  color: i == _currentPage ? PUSHAPKAColors.electricBlue : PUSHAPKAColors.border,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
            ),
          ),

          const SizedBox(height: 32),

          // CTA Button
          if (_currentPage == _pages.length - 1) ...[
            _buildGetStartedButton(),
            const SizedBox(height: 16),
            _buildLoginLink(),
          ] else
            _buildNextButton(),
        ],
      ),
    );
  }

  Widget _buildGetStartedButton() {
    return GestureDetector(
      onTap: () => context.go(AppRoutes.register),
      child: Container(
        width: double.infinity,
        height: 60,
        decoration: BoxDecoration(
          gradient: PUSHAPKAColors.primaryGradient,
          borderRadius: BorderRadius.circular(PUSHAPKARadius.lg),
          boxShadow: [
            BoxShadow(
              color: PUSHAPKAColors.electricBlue.withOpacity(0.4),
              blurRadius: 20,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              'Get Started',
              style: PUSHAPKATypography.titleMedium.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(width: 12),
            const Icon(Icons.arrow_forward_rounded, color: Colors.white),
          ],
        ),
      ),
    ).animate().scale(delay: 100.ms, curve: Curves.elasticOut);
  }

  Widget _buildNextButton() {
    return GestureDetector(
      onTap: () => _pageController.nextPage(duration: 400.ms, curve: Curves.easeInOutCubic),
      child: Container(
        width: 60,
        height: 60,
        decoration: BoxDecoration(
          color: PUSHAPKAColors.electricBlue,
          shape: BoxShape.circle,
          boxShadow: [
            BoxShadow(
              color: PUSHAPKAColors.electricBlue.withOpacity(0.4),
              blurRadius: 16,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: const Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 26),
      ),
    );
  }

  Widget _buildLoginLink() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text('Already have an account? ', style: PUSHAPKATypography.bodyMedium),
        GestureDetector(
          onTap: () => context.go(AppRoutes.login),
          child: Text(
            'Log in',
            style: PUSHAPKATypography.bodyMedium.copyWith(
              color: PUSHAPKAColors.electricBlue,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ],
    );
  }
}

class _OnboardingPage {
  final String tag;
  final String title;
  final String description;
  final Color accentColor;
  final IconData icon;

  const _OnboardingPage({
    required this.tag,
    required this.title,
    required this.description,
    required this.accentColor,
    required this.icon,
  });
}

