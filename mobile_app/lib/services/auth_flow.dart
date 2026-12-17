import 'package:flutter/material.dart';

import '../screens/login_screen.dart';
import 'session_service.dart';

/// Shared helper for screens that discover the saved session is no longer valid.
class AuthFlow {
  /// Clears the saved session and returns to the login screen.
  static Future<void> signOutToLogin(
    BuildContext context, {
    String? message,
  }) async {
    await SessionService.clear();

    if (!context.mounted) return;

    if (message != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(message)),
      );
    }

    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (route) => false,
    );
  }
}