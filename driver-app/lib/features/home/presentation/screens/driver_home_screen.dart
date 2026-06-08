import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

import '../../../../core/theme/app_theme.dart';
import '../bloc/driver_home_bloc.dart';
import '../widgets/driver_status_toggle.dart';
import '../widgets/earnings_summary_widget.dart';
import '../widgets/ride_request_sheet.dart';
import '../widgets/trip_navigation_sheet.dart';

class DriverHomeScreen extends StatefulWidget {
  const DriverHomeScreen({super.key});

  @override
  State<DriverHomeScreen> createState() => _DriverHomeScreenState();
}

class _DriverHomeScreenState extends State<DriverHomeScreen> {
  GoogleMapController? _mapController;
  bool _showRideRequest = false;

  @override
  void initState() {
    super.initState();
    context.read<DriverHomeBloc>().add(DriverHomeInitEvent());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      body: BlocConsumer<DriverHomeBloc, DriverHomeState>(
        listener: (ctx, state) {
          if (state is DriverRideOfferReceived) {
            _showRideRequestSheet(state.rideOffer);
          }
        },
        builder: (ctx, state) {
          return Stack(
            children: [
              // Full-screen map
              _buildMap(state),

              // Top bar
              _buildTopBar(state),

              // Bottom panel
              _buildBottomPanel(state),

              // Ride request overlay
              if (state is DriverRideOfferReceived && _showRideRequest)
                RideRequestSheet(
                  offer: state.rideOffer,
                  onAccept: () {
                    setState(() => _showRideRequest = false);
                    ctx.read<DriverHomeBloc>().add(AcceptRideEvent(rideId: state.rideOffer.rideId));
                  },
                  onDecline: () {
                    setState(() => _showRideRequest = false);
                    ctx.read<DriverHomeBloc>().add(DeclineRideEvent(rideId: state.rideOffer.rideId));
                  },
                ),

              // Active trip navigation
              if (state is DriverOnTrip)
                TripNavigationSheet(trip: state.trip),
            ],
          );
        },
      ),
    );
  }

  Widget _buildMap(DriverHomeState state) {
    return GoogleMap(
      initialCameraPosition: const CameraPosition(
        target: LatLng(12.9716, 77.5946),
        zoom: 14,
      ),
      mapType: MapType.normal,
      myLocationEnabled: true,
      myLocationButtonEnabled: false,
      zoomControlsEnabled: false,
      compassEnabled: false,
      onMapCreated: (ctrl) {
        _mapController = ctrl;
        ctrl.setMapStyle(_PUSHAPKAMapStyle);
      },
    );
  }

  Widget _buildTopBar(DriverHomeState state) {
    final isOnline = state is DriverOnline || state is DriverRideOfferReceived || state is DriverOnTrip;

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            // Status indicator
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: PUSHAPKAColors.glassSurface,
                borderRadius: BorderRadius.circular(PUSHAPKARadius.full),
                border: Border.all(
                  color: isOnline ? PUSHAPKAColors.neonGreen : PUSHAPKAColors.border,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 300),
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: isOnline ? PUSHAPKAColors.neonGreen : PUSHAPKAColors.textTertiary,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    isOnline ? 'ONLINE' : 'OFFLINE',
                    style: PUSHAPKATypography.caption.copyWith(
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1,
                      color: isOnline ? PUSHAPKAColors.neonGreen : PUSHAPKAColors.textTertiary,
                    ),
                  ),
                ],
              ),
            ),

            const Spacer(),

            // Earnings today
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: BoxDecoration(
                color: PUSHAPKAColors.glassSurface,
                borderRadius: BorderRadius.circular(PUSHAPKARadius.full),
                border: Border.all(color: PUSHAPKAColors.border),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.account_balance_wallet_rounded, size: 16, color: PUSHAPKAColors.neonGreen),
                  const SizedBox(width: 6),
                  Text(
                    '₹${(state is DriverOnline ? state.todayEarnings : 0.0).toStringAsFixed(0)}',
                    style: PUSHAPKATypography.labelLarge.copyWith(color: PUSHAPKAColors.neonGreen),
                  ),
                ],
              ),
            ),
          ],
        ),
      ).animate().fadeIn(duration: 600.ms).slideY(begin: -0.2),
    );
  }

  Widget _buildBottomPanel(DriverHomeState state) {
    return Positioned(
      bottom: 0,
      left: 0,
      right: 0,
      child: Container(
        decoration: const BoxDecoration(
          color: PUSHAPKAColors.surfaceDark,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          border: Border(top: BorderSide(color: PUSHAPKAColors.border)),
        ),
        padding: const EdgeInsets.all(20),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 36,
                height: 4,
                margin: const EdgeInsets.only(bottom: 20),
                decoration: BoxDecoration(
                  color: PUSHAPKAColors.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),

              // Online/Offline toggle
              DriverStatusToggle(
                isOnline: state is DriverOnline || state is DriverOnTrip,
                onToggle: (goOnline) {
                  if (goOnline) {
                    context.read<DriverHomeBloc>().add(GoOnlineEvent());
                  } else {
                    context.read<DriverHomeBloc>().add(GoOfflineEvent());
                  }
                },
              ),

              const SizedBox(height: 16),

              // Earnings summary
              if (state is DriverOnline)
                EarningsSummaryWidget(
                  todayEarnings: state.todayEarnings,
                  tripsCompleted: state.tripsToday,
                  onlineHours: state.onlineHoursToday,
                ),
            ],
          ),
        ),
      ).animate().slideY(begin: 0.3, end: 0, duration: 500.ms, curve: Curves.easeOutCubic),
    );
  }

  void _showRideRequestSheet(dynamic offer) {
    setState(() => _showRideRequest = true);
  }

  static const String _PUSHAPKAMapStyle = '''
    [
      {"elementType": "geometry", "stylers": [{"color": "#0d0d22"}]},
      {"elementType": "labels.text.fill", "stylers": [{"color": "#ffffff50"}]},
      {"elementType": "labels.text.stroke", "stylers": [{"color": "#050510"}]},
      {"featureType": "road", "elementType": "geometry", "stylers": [{"color": "#1e1e4a"}]},
      {"featureType": "road.arterial", "elementType": "geometry", "stylers": [{"color": "#2a2a5a"}]},
      {"featureType": "road.highway", "elementType": "geometry", "stylers": [{"color": "#0a84ff30"}]},
      {"featureType": "water", "elementType": "geometry", "stylers": [{"color": "#050510"}]},
      {"featureType": "poi", "elementType": "geometry", "stylers": [{"color": "#111130"}]},
      {"featureType": "poi.park", "elementType": "geometry.fill", "stylers": [{"color": "#0a1a0a"}]},
      {"featureType": "transit.station", "elementType": "geometry", "stylers": [{"color": "#16163a"}]}
    ]
  ''';
}

