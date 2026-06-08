import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../../../../core/theme/app_theme.dart';
import '../../../../core/config/app_config.dart';
import '../../../../shared/widgets/PUSHAPKA_card.dart';
import '../widgets/driver_info_panel.dart';
import '../widgets/trip_status_stepper.dart';
import '../widgets/eta_display.dart';
import '../widgets/sos_button.dart';

class RideTrackingScreen extends StatefulWidget {
  final String rideId;
  const RideTrackingScreen({super.key, required this.rideId});

  @override
  State<RideTrackingScreen> createState() => _RideTrackingScreenState();
}

class _RideTrackingScreenState extends State<RideTrackingScreen> with TickerProviderStateMixin {
  GoogleMapController? _mapController;
  late io.Socket _socket;
  late AnimationController _pulseController;

  LatLng? _driverLocation;
  LatLng? _pickupLocation;
  LatLng? _dropoffLocation;
  String _rideStatus = 'searching';
  Map<String, dynamic>? _driverInfo;
  Map<String, dynamic>? _rideData;
  int _etaMinutes = 0;
  Set<Marker> _markers = {};
  Set<Polyline> _polylines = {};

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(vsync: this, duration: const Duration(seconds: 2))..repeat(reverse: true);
    _connectSocket();
    _loadRideData();
  }

  @override
  void dispose() {
    _socket.disconnect();
    _mapController?.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  void _connectSocket() {
    _socket = io.io(AppConfig.wsUrl, <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': true,
    });

    _socket.on('connect', (_) {
      _socket.emit('join_ride', {'rideId': widget.rideId});
    });

    _socket.on('driver_location', (data) {
      if (mounted) {
        setState(() {
          _driverLocation = LatLng(data['lat'], data['lng']);
          _updateDriverMarker();
        });
        _animateCameraToDriver();
      }
    });

    _socket.on('ride_status_update', (data) {
      if (mounted) {
        setState(() {
          _rideStatus = data['status'];
          _etaMinutes = data['etaMinutes'] ?? 0;
        });

        if (data['status'] == 'completed') {
          Future.delayed(const Duration(seconds: 2), () {
            if (mounted) context.go('/history/${widget.rideId}');
          });
        }
      }
    });

    _socket.on('driver_assigned', (data) {
      if (mounted) {
        setState(() {
          _driverInfo = data['driver'];
          _rideStatus = 'driver_assigned';
        });
      }
    });

    _socket.on('eta_update', (data) {
      if (mounted) setState(() => _etaMinutes = data['minutes'] ?? 0);
    });
  }

  Future<void> _loadRideData() async {
    // Would load ride data from API
    // For now, initialize with default state
    setState(() {
      _rideStatus = 'searching';
    });
  }

  void _updateDriverMarker() {
    if (_driverLocation == null) return;

    final driverMarker = Marker(
      markerId: const MarkerId('driver'),
      position: _driverLocation!,
      icon: BitmapDescriptor.defaultMarkerWithHue(BitmapDescriptor.hueAzure),
      infoWindow: InfoWindow(title: _driverInfo?['firstName'] ?? 'Driver'),
      anchor: const Offset(0.5, 0.5),
    );

    setState(() {
      _markers.removeWhere((m) => m.markerId.value == 'driver');
      _markers.add(driverMarker);
    });
  }

  void _animateCameraToDriver() {
    if (_driverLocation == null || _mapController == null) return;
    _mapController!.animateCamera(CameraUpdate.newLatLng(_driverLocation!));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      body: Stack(
        children: [
          // Full-screen map
          GoogleMap(
            initialCameraPosition: const CameraPosition(
              target: LatLng(12.9716, 77.5946),
              zoom: 15,
            ),
            markers: _markers,
            polylines: _polylines,
            myLocationEnabled: true,
            myLocationButtonEnabled: false,
            zoomControlsEnabled: false,
            mapType: MapType.normal,
            onMapCreated: (ctrl) {
              _mapController = ctrl;
              ctrl.setMapStyle(_PUSHAPKAMapStyle);
            },
          ),

          // Top bar with back button
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  _buildBackButton(),
                  const Spacer(),
                  EtaDisplay(etaMinutes: _etaMinutes, status: _rideStatus),
                ],
              ),
            ).animate().fadeIn(),
          ),

          // SOS button (always visible during ride)
          Positioned(
            top: 100,
            right: 16,
            child: SosButton(rideId: widget.rideId),
          ),

          // Bottom info panel
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: _buildBottomPanel(),
          ),
        ],
      ),
    );
  }

  Widget _buildBackButton() {
    return GestureDetector(
      onTap: () => _showCancelDialog(),
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          color: PUSHAPKAColors.glassSurface,
          borderRadius: BorderRadius.circular(PUSHAPKARadius.md),
          border: Border.all(color: PUSHAPKAColors.border),
        ),
        child: const Icon(Icons.arrow_back_rounded, color: PUSHAPKAColors.textPrimary, size: 22),
      ),
    );
  }

  Widget _buildBottomPanel() {
    return Container(
      decoration: const BoxDecoration(
        color: PUSHAPKAColors.surfaceDark,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        border: Border(top: BorderSide(color: PUSHAPKAColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 36,
                height: 4,
                margin: const EdgeInsets.only(bottom: 20),
                decoration: BoxDecoration(color: PUSHAPKAColors.border, borderRadius: BorderRadius.circular(2)),
              ),

              // Status stepper
              TripStatusStepper(status: _rideStatus),
              const SizedBox(height: 20),

              // Driver info
              if (_driverInfo != null) ...[
                DriverInfoPanel(
                  driverName: '${_driverInfo!['firstName']} ${_driverInfo!['lastName']}',
                  rating: _driverInfo!['rating']?.toDouble() ?? 5.0,
                  vehicleMake: _driverInfo!['vehicleMake'] ?? '',
                  vehicleModel: _driverInfo!['vehicleModel'] ?? '',
                  vehicleColor: _driverInfo!['vehicleColor'] ?? '',
                  plateNumber: _driverInfo!['plateNumber'] ?? '',
                  avatarUrl: _driverInfo!['avatarUrl'],
                  onCallDriver: () => _callDriver(),
                  onMessageDriver: () => _messageDriver(),
                ),
                const SizedBox(height: 16),
              ],

              // Safety indicator
              if (['in_progress', 'driver_arriving'].contains(_rideStatus))
                _buildSafetyBadge(),
            ],
          ),
        ),
      ),
    ).animate().slideY(begin: 0.3, end: 0, duration: 500.ms, curve: Curves.easeOutCubic);
  }

  Widget _buildSafetyBadge() {
    return AnimatedBuilder(
      animation: _pulseController,
      builder: (ctx, child) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        decoration: BoxDecoration(
          color: PUSHAPKAColors.neonGreen.withOpacity(0.05 + _pulseController.value * 0.05),
          borderRadius: BorderRadius.circular(PUSHAPKARadius.md),
          border: Border.all(
            color: PUSHAPKAColors.neonGreen.withOpacity(0.2 + _pulseController.value * 0.2),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.shield_rounded, size: 16, color: PUSHAPKAColors.neonGreen.withOpacity(0.7 + _pulseController.value * 0.3)),
            const SizedBox(width: 8),
            Text(
              'AI Safety Shield Active',
              style: PUSHAPKATypography.labelMedium.copyWith(color: PUSHAPKAColors.neonGreen),
            ),
          ],
        ),
      ),
    );
  }

  void _showCancelDialog() {
    showModalBottomSheet(
      context: context,
      backgroundColor: PUSHAPKAColors.surfaceDark,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Cancel Ride?', style: PUSHAPKATypography.headlineMedium),
            const SizedBox(height: 8),
            Text(
              'Cancelling after driver assignment may incur a cancellation fee.',
              style: PUSHAPKATypography.bodyMedium,
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () => Navigator.pop(ctx),
                    child: const Text('Keep Ride'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: PUSHAPKAColors.error),
                    onPressed: () {
                      Navigator.pop(ctx);
                      _cancelRide();
                    },
                    child: const Text('Cancel'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
  }

  void _cancelRide() {
    _socket.emit('cancel_ride', {'rideId': widget.rideId, 'reason': 'user_cancelled'});
    context.go('/');
  }

  void _callDriver() {
    // Open phone dialer
  }

  void _messageDriver() {
    // Open in-app chat
  }

  static const String _PUSHAPKAMapStyle = '''
    [
      {"elementType": "geometry", "stylers": [{"color": "#0d0d22"}]},
      {"elementType": "labels.text.fill", "stylers": [{"color": "#ffffff50"}]},
      {"elementType": "labels.text.stroke", "stylers": [{"color": "#050510"}]},
      {"featureType": "road", "elementType": "geometry", "stylers": [{"color": "#1e1e4a"}]},
      {"featureType": "road.highway", "elementType": "geometry", "stylers": [{"color": "#0a84ff40"}]},
      {"featureType": "water", "elementType": "geometry", "stylers": [{"color": "#050510"}]},
      {"featureType": "poi", "elementType": "geometry", "stylers": [{"color": "#111130"}]}
    ]
  ''';
}

