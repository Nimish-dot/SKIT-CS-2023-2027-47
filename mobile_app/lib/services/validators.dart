/// Form validators shared by the login, registration and account screens.
class Validators {
  static final RegExp _emailRegex = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$');

  static String? requiredField(String? value, String label) {
    if (value == null || value.trim().isEmpty) {
      return '$label is required';
    }
    return null;
  }

  static String? email(String? value) {
    if (value == null || value.trim().isEmpty) {
      return 'Email is required';
    }
    if (!_emailRegex.hasMatch(value.trim())) {
      return 'Enter a valid email address';
    }
    return null;
  }

  static String? password(String? value) {
    if (value == null || value.isEmpty) {
      return 'Password is required';
    }
    if (value.length < 6) {
      return 'Password must be at least 6 characters';
    }
    return null;
  }

  /// Age is optional; if given it must be a whole number from 5 to 100
  /// (same rule as the backend).
  static String? optionalAge(String? value) {
    if (value == null || value.trim().isEmpty) {
      return null;
    }

    final age = int.tryParse(value.trim());

    if (age == null || age < 5 || age > 100) {
      return 'Age must be a whole number between 5 and 100';
    }
    return null;
  }

  /// The confirmation must match the password typed above it.
  static String? confirmPassword(String? value, String original) {
    if (value == null || value.isEmpty) {
      return 'Please confirm your new password';
    }
    if (value != original) {
      return 'Passwords do not match';
    }
    return null;
  }
}