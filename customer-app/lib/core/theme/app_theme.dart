import 'package:flutter/material.dart';

/// PUSHAPKA Design System — Luxury Cyber Mobility UI
/// Tesla-grade precision meets futuristic mobility aesthetics
abstract class PUSHAPKAColors {
  // Brand Core
  static const Color electricBlue = Color(0xFF0A84FF);
  static const Color neonCyan = Color(0xFF00F5FF);
  static const Color electricViolet = Color(0xFF6B21FF);
  static const Color neonGreen = Color(0xFF00FF88);

  // Dark Surfaces
  static const Color darkVoid = Color(0xFF050510);
  static const Color surfaceDark = Color(0xFF0D0D22);
  static const Color surfaceCard = Color(0xFF111130);
  static const Color surfaceElevated = Color(0xFF16163A);
  static const Color border = Color(0xFF1E1E4A);
  static const Color borderGlow = Color(0xFF0A84FF40);

  // Glass
  static const Color glassSurface = Color(0x0FFFFFFF);
  static const Color glassHighlight = Color(0x1AFFFFFF);

  // Text
  static const Color textPrimary = Color(0xFFFFFFFF);
  static const Color textSecondary = Color(0x99FFFFFF);
  static const Color textTertiary = Color(0x60FFFFFF);
  static const Color textDisabled = Color(0x33FFFFFF);

  // Semantic
  static const Color success = Color(0xFF00FF88);
  static const Color warning = Color(0xFFFF9500);
  static const Color error = Color(0xFFFF3B30);
  static const Color info = Color(0xFF0A84FF);

  // Gradients helpers
  static const LinearGradient primaryGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [electricBlue, electricViolet],
  );

  static const LinearGradient surfaceGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [surfaceDark, darkVoid],
  );

  static const LinearGradient mapOverlayGradient = LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Color(0xCC050510), Colors.transparent, Colors.transparent, Color(0xFF050510)],
    stops: [0.0, 0.25, 0.6, 1.0],
  );
}

abstract class PUSHAPKATypography {
  static const String fontFamily = 'SatoshiVariable';

  static const TextStyle displayLarge = TextStyle(
    fontFamily: fontFamily,
    fontSize: 56,
    fontWeight: FontWeight.w800,
    letterSpacing: -1.5,
    height: 1.0,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle displayMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 40,
    fontWeight: FontWeight.w700,
    letterSpacing: -1.0,
    height: 1.1,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle displaySmall = TextStyle(
    fontFamily: fontFamily,
    fontSize: 32,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.5,
    height: 1.15,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle headlineLarge = TextStyle(
    fontFamily: fontFamily,
    fontSize: 24,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.3,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle headlineMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 20,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.2,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle titleLarge = TextStyle(
    fontFamily: fontFamily,
    fontSize: 18,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.1,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle titleMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 16,
    fontWeight: FontWeight.w600,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle bodyLarge = TextStyle(
    fontFamily: fontFamily,
    fontSize: 16,
    fontWeight: FontWeight.w400,
    color: PUSHAPKAColors.textSecondary,
    height: 1.5,
  );

  static const TextStyle bodyMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 14,
    fontWeight: FontWeight.w400,
    color: PUSHAPKAColors.textSecondary,
    height: 1.5,
  );

  static const TextStyle labelLarge = TextStyle(
    fontFamily: fontFamily,
    fontSize: 14,
    fontWeight: FontWeight.w600,
    letterSpacing: 0.5,
    color: PUSHAPKAColors.textPrimary,
  );

  static const TextStyle labelMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 12,
    fontWeight: FontWeight.w500,
    letterSpacing: 0.3,
    color: PUSHAPKAColors.textSecondary,
  );

  static const TextStyle caption = TextStyle(
    fontFamily: fontFamily,
    fontSize: 11,
    fontWeight: FontWeight.w400,
    letterSpacing: 0.2,
    color: PUSHAPKAColors.textTertiary,
  );
}

abstract class PUSHAPKATheme {
  static ThemeData dark() {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      fontFamily: PUSHAPKATypography.fontFamily,
      scaffoldBackgroundColor: PUSHAPKAColors.darkVoid,
      colorScheme: const ColorScheme.dark(
        primary: PUSHAPKAColors.electricBlue,
        secondary: PUSHAPKAColors.neonCyan,
        tertiary: PUSHAPKAColors.electricViolet,
        surface: PUSHAPKAColors.surfaceDark,
        error: PUSHAPKAColors.error,
        onPrimary: PUSHAPKAColors.textPrimary,
        onSecondary: PUSHAPKAColors.textPrimary,
        onSurface: PUSHAPKAColors.textPrimary,
        outline: PUSHAPKAColors.border,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        foregroundColor: PUSHAPKAColors.textPrimary,
        titleTextStyle: PUSHAPKATypography.titleLarge,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: PUSHAPKAColors.electricBlue,
          foregroundColor: PUSHAPKAColors.textPrimary,
          minimumSize: const Size(double.infinity, 56),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          textStyle: PUSHAPKATypography.labelLarge,
          elevation: 0,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: PUSHAPKAColors.electricBlue,
          minimumSize: const Size(double.infinity, 56),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          side: const BorderSide(color: PUSHAPKAColors.electricBlue, width: 1.5),
          textStyle: PUSHAPKATypography.labelLarge,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: PUSHAPKAColors.electricBlue,
          textStyle: PUSHAPKATypography.labelLarge,
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: PUSHAPKAColors.surfaceCard,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: PUSHAPKAColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: PUSHAPKAColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: PUSHAPKAColors.electricBlue, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: PUSHAPKAColors.error),
        ),
        hintStyle: PUSHAPKATypography.bodyMedium,
        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: PUSHAPKAColors.surfaceDark,
        modalBackgroundColor: PUSHAPKAColors.surfaceDark,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        showDragHandle: true,
        dragHandleColor: PUSHAPKAColors.border,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: PUSHAPKAColors.surfaceDark,
        indicatorColor: PUSHAPKAColors.electricBlue.withOpacity(0.15),
        labelTextStyle: MaterialStateProperty.resolveWith((states) {
          if (states.contains(MaterialState.selected)) {
            return PUSHAPKATypography.labelMedium.copyWith(color: PUSHAPKAColors.electricBlue);
          }
          return PUSHAPKATypography.labelMedium;
        }),
        iconTheme: MaterialStateProperty.resolveWith((states) {
          if (states.contains(MaterialState.selected)) {
            return const IconThemeData(color: PUSHAPKAColors.electricBlue, size: 24);
          }
          return const IconThemeData(color: PUSHAPKAColors.textTertiary, size: 24);
        }),
      ),
      cardTheme: CardTheme(
        color: PUSHAPKAColors.surfaceCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: PUSHAPKAColors.border, width: 1),
        ),
      ),
      dividerTheme: const DividerThemeData(color: PUSHAPKAColors.border, thickness: 1),
      textTheme: const TextTheme(
        displayLarge: PUSHAPKATypography.displayLarge,
        displayMedium: PUSHAPKATypography.displayMedium,
        displaySmall: PUSHAPKATypography.displaySmall,
        headlineLarge: PUSHAPKATypography.headlineLarge,
        headlineMedium: PUSHAPKATypography.headlineMedium,
        titleLarge: PUSHAPKATypography.titleLarge,
        titleMedium: PUSHAPKATypography.titleMedium,
        bodyLarge: PUSHAPKATypography.bodyLarge,
        bodyMedium: PUSHAPKATypography.bodyMedium,
        labelLarge: PUSHAPKATypography.labelLarge,
        labelMedium: PUSHAPKATypography.labelMedium,
        bodySmall: PUSHAPKATypography.caption,
      ),
    );
  }
}

// Spacing system
abstract class PUSHAPKASpacing {
  static const double xxs = 4;
  static const double xs = 8;
  static const double sm = 12;
  static const double md = 16;
  static const double lg = 20;
  static const double xl = 24;
  static const double xxl = 32;
  static const double xxxl = 48;
  static const double huge = 64;
}

// Border radius
abstract class PUSHAPKARadius {
  static const double xs = 8;
  static const double sm = 12;
  static const double md = 16;
  static const double lg = 20;
  static const double xl = 24;
  static const double xxl = 28;
  static const double full = 100;
}

