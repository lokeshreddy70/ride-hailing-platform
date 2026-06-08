import 'package:bloc/bloc.dart';
import 'package:equatable/equatable.dart';

class AuthUser extends Equatable {
  final String firstName;
  final String lastName;
  final String phone;

  const AuthUser({required this.firstName, required this.lastName, required this.phone});

  @override
  List<Object?> get props => [firstName, lastName, phone];
}

abstract class AuthEvent extends Equatable {
  const AuthEvent();

  @override
  List<Object?> get props => [];
}

class AuthInitializeEvent extends AuthEvent {}

class LoginRequested extends AuthEvent {
  final String phone;
  final String password;

  const LoginRequested({required this.phone, required this.password});

  @override
  List<Object?> get props => [phone, password];
}

class RegisterRequested extends AuthEvent {
  final String name;
  final String phone;
  final String password;

  const RegisterRequested({required this.name, required this.phone, required this.password});

  @override
  List<Object?> get props => [name, phone, password];
}

class VerifyOtpRequested extends AuthEvent {
  final String phone;
  final String code;

  const VerifyOtpRequested({required this.phone, required this.code});

  @override
  List<Object?> get props => [phone, code];
}

class KycSubmitted extends AuthEvent {
  final String idNumber;

  const KycSubmitted({required this.idNumber});

  @override
  List<Object?> get props => [idNumber];
}

class LogoutRequested extends AuthEvent {}

abstract class AuthState extends Equatable {
  const AuthState();

  @override
  List<Object?> get props => [];
}

class AuthUnauthenticated extends AuthState {}

class AuthAuthenticated extends AuthState {
  final AuthUser user;
  final bool needsKyc;

  const AuthAuthenticated({required this.user, this.needsKyc = false});

  @override
  List<Object?> get props => [user, needsKyc];
}

class AuthBloc extends Bloc<AuthEvent, AuthState> {
  AuthBloc() : super(AuthUnauthenticated()) {
    on<AuthInitializeEvent>((event, emit) {
      emit(AuthUnauthenticated());
    });

    on<LoginRequested>((event, emit) {
      emit(AuthAuthenticated(user: AuthUser(firstName: 'Aarya', lastName: 'Khan', phone: event.phone), needsKyc: true));
    });

    on<RegisterRequested>((event, emit) {
      emit(AuthAuthenticated(user: AuthUser(firstName: event.name.split(' ').first, lastName: event.name.split(' ').last, phone: event.phone), needsKyc: true));
    });

    on<VerifyOtpRequested>((event, emit) {
      if (state is AuthUnauthenticated) {
        emit(AuthAuthenticated(user: AuthUser(firstName: 'PUSHAPKA', lastName: 'Traveler', phone: event.phone), needsKyc: true));
      }
    });

    on<KycSubmitted>((event, emit) {
      if (state is AuthAuthenticated current) {
        emit(AuthAuthenticated(user: current.user, needsKyc: false));
      }
    });

    on<LogoutRequested>((event, emit) {
      emit(AuthUnauthenticated());
    });
  }
}
