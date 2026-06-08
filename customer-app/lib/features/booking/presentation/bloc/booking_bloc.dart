import 'package:bloc/bloc.dart';
import 'package:equatable/equatable.dart';

class Ride extends Equatable {
  final String id;
  final String pickupAddress;
  final String dropoffAddress;
  final String vehicleCategory;
  final String? promoCode;
  final DateTime? scheduledAt;

  const Ride({
    required this.id,
    required this.pickupAddress,
    required this.dropoffAddress,
    required this.vehicleCategory,
    this.promoCode,
    this.scheduledAt,
  });

  @override
  List<Object?> get props => [id, pickupAddress, dropoffAddress, vehicleCategory, promoCode, scheduledAt];
}

class FareEstimate extends Equatable {
  final String vehicleCategory;
  final double price;
  final String eta;

  const FareEstimate({required this.vehicleCategory, required this.price, required this.eta});

  @override
  List<Object?> get props => [vehicleCategory, price, eta];
}

abstract class BookingEvent extends Equatable {
  const BookingEvent();

  @override
  List<Object?> get props => [];
}

class LoadFareEstimatesEvent extends BookingEvent {
  final String pickupAddress;
  final String dropoffAddress;

  const LoadFareEstimatesEvent({required this.pickupAddress, required this.dropoffAddress});

  @override
  List<Object?> get props => [pickupAddress, dropoffAddress];
}

class ApplyPromoCodeEvent extends BookingEvent {
  final String code;

  const ApplyPromoCodeEvent({required this.code});

  @override
  List<Object?> get props => [code];
}

class CreateBookingEvent extends BookingEvent {
  final String pickupAddress;
  final String dropoffAddress;
  final String vehicleCategory;
  final String? promoCode;
  final DateTime? scheduledAt;

  const CreateBookingEvent({
    required this.pickupAddress,
    required this.dropoffAddress,
    required this.vehicleCategory,
    this.promoCode,
    this.scheduledAt,
  });

  @override
  List<Object?> get props => [pickupAddress, dropoffAddress, vehicleCategory, promoCode, scheduledAt];
}

abstract class BookingState extends Equatable {
  const BookingState();

  @override
  List<Object?> get props => [];
}

class BookingInitial extends BookingState {}

class BookingLoading extends BookingState {}

class FareEstimatesLoaded extends BookingState {
  final List<FareEstimate> estimates;

  const FareEstimatesLoaded(this.estimates);

  @override
  List<Object?> get props => [estimates];
}

class BookingCreated extends BookingState {
  final Ride ride;

  const BookingCreated(this.ride);

  @override
  List<Object?> get props => [ride];
}

class BookingError extends BookingState {
  final String message;

  const BookingError(this.message);

  @override
  List<Object?> get props => [message];
}

class BookingBloc extends Bloc<BookingEvent, BookingState> {
  BookingBloc() : super(BookingInitial()) {
    on<LoadFareEstimatesEvent>((event, emit) async {
      emit(BookingLoading());
      await Future.delayed(const Duration(milliseconds: 350));
      emit(const FareEstimatesLoaded([
        FareEstimate(vehicleCategory: 'standard', price: 4.99, eta: '5 min'),
        FareEstimate(vehicleCategory: 'premium', price: 8.49, eta: '3 min'),
        FareEstimate(vehicleCategory: 'xl', price: 12.99, eta: '4 min'),
      ]));
    });

    on<ApplyPromoCodeEvent>((event, emit) {
      if (state is FareEstimatesLoaded) {
        emit(state);
      }
    });

    on<CreateBookingEvent>((event, emit) async {
      emit(BookingLoading());
      await Future.delayed(const Duration(milliseconds: 500));
      if (event.pickupAddress.isEmpty || event.dropoffAddress.isEmpty) {
        emit(const BookingError('Pick-up and drop-off locations are required.'));
        return;
      }
      final ride = Ride(
        id: DateTime.now().millisecondsSinceEpoch.toString(),
        pickupAddress: event.pickupAddress,
        dropoffAddress: event.dropoffAddress,
        vehicleCategory: event.vehicleCategory,
        promoCode: event.promoCode,
        scheduledAt: event.scheduledAt,
      );
      emit(BookingCreated(ride));
    });
  }
}
