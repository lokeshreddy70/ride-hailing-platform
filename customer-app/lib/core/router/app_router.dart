import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/presentation/bloc/auth_bloc.dart';
import '../../features/auth/presentation/screens/onboarding_screen.dart';
import '../../features/auth/presentation/screens/login_screen.dart';
import '../../features/auth/presentation/screens/register_screen.dart';
import '../../features/auth/presentation/screens/verify_otp_screen.dart';
import '../../features/auth/presentation/screens/kyc_screen.dart';
import '../../features/home/presentation/screens/home_screen.dart';
import '../../features/booking/presentation/screens/booking_screen.dart';
import '../../features/booking/presentation/screens/vehicle_selection_screen.dart';
import '../../features/tracking/presentation/screens/ride_tracking_screen.dart';
import '../../features/self_drive/presentation/screens/self_drive_browse_screen.dart';
import '../../features/self_drive/presentation/screens/self_drive_booking_screen.dart';
import '../../features/self_drive/presentation/screens/vehicle_detail_screen.dart';
import '../../features/wallet/presentation/screens/wallet_screen.dart';
import '../../features/wallet/presentation/screens/topup_screen.dart';
import '../../features/profile/presentation/screens/profile_screen.dart';
import '../../features/profile/presentation/screens/edit_profile_screen.dart';
import '../../features/safety/presentation/screens/safety_center_screen.dart';
import '../../features/safety/presentation/screens/trusted_contacts_screen.dart';
import '../../features/notifications/presentation/screens/notifications_screen.dart';
import '../../features/support/presentation/screens/support_screen.dart';
import '../../features/support/presentation/screens/ticket_detail_screen.dart';
import '../../features/history/presentation/screens/trip_history_screen.dart';
import '../../features/history/presentation/screens/trip_detail_screen.dart';
import '../../features/subscription/presentation/screens/subscription_screen.dart';
import '../widgets/main_shell.dart';

class AppRoutes {
  static const String onboarding = '/onboarding';
  static const String login = '/login';
  static const String register = '/register';
  static const String verifyOtp = '/verify-otp';
  static const String kyc = '/kyc';
  static const String home = '/';
  static const String booking = '/booking';
  static const String vehicleSelection = '/booking/vehicle-select';
  static const String rideTracking = '/ride/:rideId';
  static const String selfDriveBrowse = '/self-drive';
  static const String selfDriveBooking = '/self-drive/book/:vehicleId';
  static const String vehicleDetail = '/self-drive/vehicle/:vehicleId';
  static const String wallet = '/wallet';
  static const String topUp = '/wallet/topup';
  static const String profile = '/profile';
  static const String editProfile = '/profile/edit';
  static const String safetyCenter = '/safety';
  static const String trustedContacts = '/safety/contacts';
  static const String notifications = '/notifications';
  static const String support = '/support';
  static const String ticketDetail = '/support/ticket/:ticketId';
  static const String tripHistory = '/history';
  static const String tripDetail = '/history/:rideId';
  static const String subscription = '/subscription';
}

class AppRouter {
  final AuthBloc authBloc;

  AppRouter(this.authBloc);

  late final GoRouter router = GoRouter(
    initialLocation: AppRoutes.onboarding,
    debugLogDiagnostics: false,
    refreshListenable: GoRouterAuthNotifier(authBloc),
    redirect: (context, state) {
      final authState = authBloc.state;
      final isOnAuthRoute = state.matchedLocation.startsWith('/login') ||
          state.matchedLocation.startsWith('/register') ||
          state.matchedLocation.startsWith('/verify-otp') ||
          state.matchedLocation.startsWith('/onboarding');

      if (authState is AuthAuthenticated) {
        if (isOnAuthRoute) return AppRoutes.home;
        if (authState.needsKyc && !state.matchedLocation.startsWith('/kyc')) {
          return AppRoutes.kyc;
        }
        return null;
      }

      if (authState is AuthUnauthenticated) {
        if (!isOnAuthRoute) return AppRoutes.onboarding;
      }

      return null;
    },
    routes: [
      // Auth flow
      GoRoute(path: AppRoutes.onboarding, builder: (_, __) => const OnboardingScreen()),
      GoRoute(path: AppRoutes.login, builder: (_, __) => const LoginScreen()),
      GoRoute(path: AppRoutes.register, builder: (_, __) => const RegisterScreen()),
      GoRoute(
        path: AppRoutes.verifyOtp,
        builder: (ctx, state) => VerifyOtpScreen(
          phone: state.uri.queryParameters['phone'] ?? '',
          purpose: state.uri.queryParameters['purpose'] ?? 'login',
        ),
      ),
      GoRoute(path: AppRoutes.kyc, builder: (_, __) => const KycScreen()),

      // Main app shell with bottom navigation
      ShellRoute(
        builder: (context, state, child) => MainShell(child: child),
        routes: [
          GoRoute(path: AppRoutes.home, builder: (_, __) => const HomeScreen()),
          GoRoute(path: AppRoutes.booking, builder: (_, __) => const BookingScreen()),
          GoRoute(path: AppRoutes.vehicleSelection, builder: (_, __) => const VehicleSelectionScreen()),
          GoRoute(path: AppRoutes.wallet, builder: (_, __) => const WalletScreen()),
          GoRoute(path: AppRoutes.profile, builder: (_, __) => const ProfileScreen()),
          GoRoute(path: AppRoutes.safetyCenter, builder: (_, __) => const SafetyCenterScreen()),
          GoRoute(path: AppRoutes.tripHistory, builder: (_, __) => const TripHistoryScreen()),
          GoRoute(path: AppRoutes.subscription, builder: (_, __) => const SubscriptionScreen()),
        ],
      ),

      // Full-screen routes (no shell)
      GoRoute(
        path: AppRoutes.rideTracking,
        builder: (ctx, state) => RideTrackingScreen(rideId: state.pathParameters['rideId']!),
      ),
      GoRoute(path: AppRoutes.selfDriveBrowse, builder: (_, __) => const SelfDriveBrowseScreen()),
      GoRoute(
        path: AppRoutes.selfDriveBooking,
        builder: (ctx, state) => SelfDriveBookingScreen(vehicleId: state.pathParameters['vehicleId']!),
      ),
      GoRoute(
        path: AppRoutes.vehicleDetail,
        builder: (ctx, state) => VehicleDetailScreen(vehicleId: state.pathParameters['vehicleId']!),
      ),
      GoRoute(path: AppRoutes.topUp, builder: (_, __) => const TopUpScreen()),
      GoRoute(path: AppRoutes.editProfile, builder: (_, __) => const EditProfileScreen()),
      GoRoute(path: AppRoutes.trustedContacts, builder: (_, __) => const TrustedContactsScreen()),
      GoRoute(path: AppRoutes.notifications, builder: (_, __) => const NotificationsScreen()),
      GoRoute(path: AppRoutes.support, builder: (_, __) => const SupportScreen()),
      GoRoute(
        path: AppRoutes.ticketDetail,
        builder: (ctx, state) => TicketDetailScreen(ticketId: state.pathParameters['ticketId']!),
      ),
      GoRoute(
        path: AppRoutes.tripDetail,
        builder: (ctx, state) => TripDetailScreen(rideId: state.pathParameters['rideId']!),
      ),
    ],
  );
}

class GoRouterAuthNotifier extends ChangeNotifier {
  final AuthBloc _authBloc;

  GoRouterAuthNotifier(this._authBloc) {
    _authBloc.stream.listen((_) => notifyListeners());
  }
}
