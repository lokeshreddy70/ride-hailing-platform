import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:go_router/go_router.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/router/app_router.dart';
import '../../../../shared/widgets/PUSHAPKA_card.dart';
import '../bloc/booking_bloc.dart';
import '../widgets/location_search_field.dart';
import '../widgets/vehicle_category_selector.dart';
import '../widgets/fare_estimate_card.dart';
import '../widgets/schedule_picker.dart';

class BookingScreen extends StatefulWidget {
  const BookingScreen({super.key});

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen> {
  final TextEditingController _pickupController = TextEditingController();
  final TextEditingController _dropoffController = TextEditingController();
  String? _selectedCategory = 'standard';
  String? _promoCode;
  DateTime? _scheduledAt;
  bool _showSchedulePicker = false;

  @override
  void dispose() {
    _pickupController.dispose();
    _dropoffController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PUSHAPKAColors.darkVoid,
      appBar: _buildAppBar(),
      body: BlocConsumer<BookingBloc, BookingState>(
        listener: (context, state) {
          if (state is BookingCreated) {
            context.go('/ride/${state.ride.id}');
          } else if (state is BookingError) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: Text(state.message),
                backgroundColor: PUSHAPKAColors.error,
                behavior: SnackBarBehavior.floating,
              ),
            );
          }
        },
        builder: (context, state) {
          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Column(
                  children: [
                    _buildLocationSection(),
                    _buildScheduleToggle(),
                    if (_showSchedulePicker)
                      SchedulePicker(
                        onScheduleSelected: (dt) => setState(() => _scheduledAt = dt),
                      ).animate().fadeIn().slideY(begin: -0.2),
                    const SizedBox(height: 24),
                    _buildVehicleSelector(state),
                    if (state is FareEstimatesLoaded) ...[
                      const SizedBox(height: 20),
                      _buildFareEstimates(state, context),
                    ],
                    const SizedBox(height: 20),
                    _buildPromoSection(),
                    const SizedBox(height: 100),
                  ],
                ),
              ),
            ],
          );
        },
      ),
      bottomNavigationBar: _buildBookButton(),
    );
  }

  AppBar _buildAppBar() {
    return AppBar(
      backgroundColor: PUSHAPKAColors.surfaceDark,
      leading: IconButton(
        icon: const Icon(Icons.arrow_back_rounded, color: PUSHAPKAColors.textPrimary),
        onPressed: () => context.pop(),
      ),
      title: const Text('Book a Ride'),
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(1),
        child: Container(height: 1, color: PUSHAPKAColors.border),
      ),
    );
  }

  Widget _buildLocationSection() {
    return Container(
      margin: const EdgeInsets.all(20),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: PUSHAPKAColors.surfaceCard,
        borderRadius: BorderRadius.circular(PUSHAPKARadius.xl),
        border: Border.all(color: PUSHAPKAColors.border),
      ),
      child: Column(
        children: [
          // Route indicator
          Row(
            children: [
              Column(
                children: [
                  Container(
                    width: 12,
                    height: 12,
                    decoration: const BoxDecoration(
                      color: PUSHAPKAColors.neonGreen,
                      shape: BoxShape.circle,
                    ),
                  ),
                  Container(
                    width: 2,
                    height: 40,
                    color: PUSHAPKAColors.border,
                  ),
                  Container(
                    width: 12,
                    height: 12,
                    decoration: BoxDecoration(
                      color: PUSHAPKAColors.electricBlue,
                      shape: BoxShape.circle,
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  children: [
                    LocationSearchField(
                      controller: _pickupController,
                      hint: 'Pick-up location',
                      icon: Icons.my_location_rounded,
                      onLocationSelected: (lat, lng, address) {
                        _pickupController.text = address;
                        _tryLoadEstimates();
                      },
                    ),
                    const SizedBox(height: 12),
                    LocationSearchField(
                      controller: _dropoffController,
                      hint: 'Where to?',
                      icon: Icons.location_on_rounded,
                      onLocationSelected: (lat, lng, address) {
                        _dropoffController.text = address;
                        _tryLoadEstimates();
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),

          const SizedBox(height: 16),

          // Swap button
          Align(
            alignment: Alignment.centerRight,
            child: GestureDetector(
              onTap: _swapLocations,
              child: Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: PUSHAPKAColors.electricBlue.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(PUSHAPKARadius.sm),
                  border: Border.all(color: PUSHAPKAColors.electricBlue.withOpacity(0.3)),
                ),
                child: const Icon(Icons.swap_vert_rounded, color: PUSHAPKAColors.electricBlue, size: 20),
              ),
            ),
          ),
        ],
      ),
    ).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1);
  }

  Widget _buildScheduleToggle() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Row(
        children: [
          _buildToggleOption('Now', !_showSchedulePicker, () {
            setState(() {
              _showSchedulePicker = false;
              _scheduledAt = null;
            });
          }),
          const SizedBox(width: 12),
          _buildToggleOption('Schedule', _showSchedulePicker, () {
            setState(() => _showSchedulePicker = true);
          }),
        ],
      ),
    );
  }

  Widget _buildToggleOption(String label, bool selected, VoidCallback onTap) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 250),
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            color: selected ? PUSHAPKAColors.electricBlue.withOpacity(0.15) : PUSHAPKAColors.surfaceCard,
            borderRadius: BorderRadius.circular(PUSHAPKARadius.md),
            border: Border.all(
              color: selected ? PUSHAPKAColors.electricBlue : PUSHAPKAColors.border,
              width: selected ? 1.5 : 1,
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                label == 'Now' ? Icons.flash_on_rounded : Icons.schedule_rounded,
                size: 18,
                color: selected ? PUSHAPKAColors.electricBlue : PUSHAPKAColors.textTertiary,
              ),
              const SizedBox(width: 8),
              Text(
                label,
                style: PUSHAPKATypography.labelMedium.copyWith(
                  color: selected ? PUSHAPKAColors.electricBlue : PUSHAPKAColors.textTertiary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildVehicleSelector(BookingState state) {
    final estimates = state is FareEstimatesLoaded ? state.estimates : null;
    return VehicleCategorySelector(
      selectedCategory: _selectedCategory,
      estimates: estimates,
      onCategorySelected: (cat) => setState(() => _selectedCategory = cat),
    );
  }

  Widget _buildFareEstimates(FareEstimatesLoaded state, BuildContext context) {
    final estimate = state.estimates.firstWhere(
      (e) => e.vehicleCategory == _selectedCategory,
      orElse: () => state.estimates.first,
    );
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: FareEstimateCard(estimate: estimate),
    );
  }

  Widget _buildPromoSection() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Row(
        children: [
          const Icon(Icons.local_offer_rounded, color: PUSHAPKAColors.neonCyan, size: 20),
          const SizedBox(width: 12),
          Expanded(
            child: TextField(
              decoration: const InputDecoration(
                hintText: 'Promo code',
                border: InputBorder.none,
                contentPadding: EdgeInsets.zero,
              ),
              style: PUSHAPKATypography.bodyMedium.copyWith(color: PUSHAPKAColors.textPrimary),
              onChanged: (v) => setState(() => _promoCode = v.isEmpty ? null : v),
            ),
          ),
          if (_promoCode != null)
            TextButton(
              onPressed: _applyPromo,
              child: Text('Apply', style: PUSHAPKATypography.labelMedium.copyWith(color: PUSHAPKAColors.neonCyan)),
            ),
        ],
      ),
    );
  }

  Widget _buildBookButton() {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: BlocBuilder<BookingBloc, BookingState>(
          builder: (context, state) {
            final isLoading = state is BookingLoading;
            return GestureDetector(
              onTap: isLoading ? null : _createBooking,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                height: 60,
                decoration: BoxDecoration(
                  gradient: isLoading ? null : PUSHAPKAColors.primaryGradient,
                  color: isLoading ? PUSHAPKAColors.surfaceCard : null,
                  borderRadius: BorderRadius.circular(PUSHAPKARadius.lg),
                  boxShadow: isLoading ? null : [
                    BoxShadow(
                      color: PUSHAPKAColors.electricBlue.withOpacity(0.4),
                      blurRadius: 20,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Center(
                  child: isLoading
                      ? const SizedBox(
                          width: 24,
                          height: 24,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation(PUSHAPKAColors.electricBlue),
                          ),
                        )
                      : Text(
                          _scheduledAt != null ? 'Schedule Ride' : 'Book Now',
                          style: PUSHAPKATypography.titleMedium.copyWith(fontWeight: FontWeight.w700),
                        ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  void _swapLocations() {
    final temp = _pickupController.text;
    _pickupController.text = _dropoffController.text;
    _dropoffController.text = temp;
  }

  void _tryLoadEstimates() {
    if (_pickupController.text.isNotEmpty && _dropoffController.text.isNotEmpty) {
      context.read<BookingBloc>().add(LoadFareEstimatesEvent(
        pickupAddress: _pickupController.text,
        dropoffAddress: _dropoffController.text,
      ));
    }
  }

  void _applyPromo() {
    if (_promoCode != null && _promoCode!.isNotEmpty) {
      context.read<BookingBloc>().add(ApplyPromoCodeEvent(code: _promoCode!));
    }
  }

  void _createBooking() {
    if (_pickupController.text.isEmpty || _dropoffController.text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter pickup and dropoff locations'),
          backgroundColor: PUSHAPKAColors.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    context.read<BookingBloc>().add(CreateBookingEvent(
      pickupAddress: _pickupController.text,
      dropoffAddress: _dropoffController.text,
      vehicleCategory: _selectedCategory ?? 'standard',
      promoCode: _promoCode,
      scheduledAt: _scheduledAt,
    ));
  }
}

