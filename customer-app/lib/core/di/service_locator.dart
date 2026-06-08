import 'package:flutter/material.dart';

import '../../features/auth/presentation/bloc/auth_bloc.dart';
import '../../features/booking/presentation/bloc/booking_bloc.dart';
import '../../features/notifications/presentation/bloc/notification_bloc.dart';
import '../router/app_router.dart';

final Map<Type, dynamic> _serviceRegistry = {};

T sl<T extends Object>() {
  final service = _serviceRegistry[T];
  if (service == null) {
    throw StateError('Service of type $T has not been registered.');
  }
  return service as T;
}

Future<void> setupServiceLocator() async {
  _serviceRegistry[AuthBloc] = AuthBloc();
  _serviceRegistry[BookingBloc] = BookingBloc();
  _serviceRegistry[NotificationBloc] = NotificationBloc()..add(NotificationInitializeEvent());
  _serviceRegistry[AppRouter] = AppRouter(sl<AuthBloc>());

  WidgetsFlutterBinding.ensureInitialized();
}
