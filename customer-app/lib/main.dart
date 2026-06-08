import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'core/config/app_config.dart';
import 'core/di/service_locator.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'core/bloc_observer.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/booking/presentation/bloc/booking_bloc.dart';
import 'features/notifications/presentation/bloc/notification_bloc.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Firebase.initializeApp();
  await Hive.initFlutter();
  await setupServiceLocator();

  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: PUSHAPKAColors.darkVoid,
    ),
  );

  Bloc.observer = PUSHAPKABlocObserver();

  runApp(const PUSHAPKAApp());
}

class PUSHAPKAApp extends StatelessWidget {
  const PUSHAPKAApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(create: (_) => sl<AuthBloc>()..add(AuthInitializeEvent())),
        BlocProvider(create: (_) => sl<BookingBloc>()),
        BlocProvider(create: (_) => sl<NotificationBloc>()..add(NotificationInitializeEvent())),
      ],
      child: MaterialApp.router(
        title: 'PUSHAPKA',
        debugShowCheckedModeBanner: false,
        theme: PUSHAPKATheme.dark(),
        routerConfig: sl<AppRouter>().router,
      ),
    );
  }
}

