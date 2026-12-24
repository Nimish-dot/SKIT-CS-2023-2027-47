import 'dart:convert';
import 'package:http/http.dart' as http;

import 'session_service.dart';

/// Thrown when the server rejects the saved session (HTTP 401/403).
/// The UI should clear the session and send the user back to login.
class AuthException implements Exception {
  final String message;
  const AuthException(this.message);

  @override
  String toString() => message;
}

class ApiService {
  // Replace with your forwarded backend URL if required.
  static const String baseUrl = 'http://localhost:5000/api';

  static const Duration _timeout = Duration(seconds: 15);

  /// JSON headers, plus `Authorization: Bearer <token>` when logged in.
  static Future<Map<String, String>> _headers({bool auth = false}) async {
    final headers = <String, String>{'Content-Type': 'application/json'};

    if (auth) {
      final token = await SessionService.getToken();
      if (token != null && token.isNotEmpty) {
        headers['Authorization'] = 'Bearer $token';
      }
    }
    return headers;
  }

  static Map<String, dynamic> _decode(http.Response response) {
    try {
      return jsonDecode(response.body) as Map<String, dynamic>;
    } catch (_) {
      throw Exception('Unexpected response from server');
    }
  }

  // ---------------------------------------------------------------
  // Authentication
  // ---------------------------------------------------------------

  static Future<Map<String, dynamic>> registerAthlete({
    required String name,
    required String email,
    required String password,
    required String sport,
    String location = '',
    int? age,
  }) async {
    final response = await http
        .post(
          Uri.parse('$baseUrl/athletes/register'),
          headers: await _headers(),
          body: jsonEncode({
            'name': name,
            'email': email,
            'password': password,
            'sport': sport,
            'location': location,
            'age': age,
          }),
        )
        .timeout(_timeout);

    final data = _decode(response);

    if (response.statusCode == 201 && data['success'] == true) {
      return data;
    }

    throw Exception(data['message'] ?? 'Athlete registration failed');
  }

  /// Logs an athlete in with email + password.
  /// Expected response: `{ success, token, athlete: {...} }`.
  static Future<Map<String, dynamic>> loginAthlete({
    required String email,
    required String password,
  }) async {
    final response = await http
        .post(
          Uri.parse('$baseUrl/athletes/login'),
          headers: await _headers(),
          body: jsonEncode({'email': email, 'password': password}),
        )
        .timeout(_timeout);

    final data = _decode(response);

    if (response.statusCode == 200 && data['success'] == true) {
      return data;
    }

    if (response.statusCode == 401) {
      throw Exception('Incorrect email or password.');
    }

    throw Exception(data['message'] ?? 'Login failed');
  }

  /// Loads the logged-in athlete's own account.
  static Future<Map<String, dynamic>> getAthleteById(String athleteId) async {
    final response = await http
        .get(
          Uri.parse('$baseUrl/athletes/$athleteId'),
          headers: await _headers(auth: true),
        )
        .timeout(_timeout);

    if (response.statusCode == 401 || response.statusCode == 403) {
      throw const AuthException('Session expired. Please login again.');
    }

    final data = _decode(response);

    if (response.statusCode == 200 && data['success'] == true) {
      return Map<String, dynamic>.from(data['athlete'] as Map);
    }

    throw Exception(data['message'] ?? 'Could not load your account');
  }

  // ---------------------------------------------------------------
  // Account management
  // ---------------------------------------------------------------

  /// Updates the logged-in athlete's profile and returns the updated athlete.
  /// A null [age] clears the age.
  static Future<Map<String, dynamic>> updateAthlete({
    required String athleteId,
    required String name,
    required String sport,
    required String location,
    int? age,
  }) async {
    final response = await http
        .patch(
          Uri.parse('$baseUrl/athletes/$athleteId'),
          headers: await _headers(auth: true),
          body: jsonEncode({
            'name': name,
            'sport': sport,
            'location': location,
            'age': age,
          }),
        )
        .timeout(_timeout);

    if (response.statusCode == 401 || response.statusCode == 403) {
      throw const AuthException('Session expired. Please login again.');
    }

    final data = _decode(response);

    if (response.statusCode == 200 && data['success'] == true) {
      return Map<String, dynamic>.from(data['athlete'] as Map);
    }

    throw Exception(data['message'] ?? 'Could not update your profile');
  }

  /// Changes the logged-in athlete's password.
  static Future<void> changePassword({
    required String athleteId,
    required String currentPassword,
    required String newPassword,
  }) async {
    final response = await http
        .post(
          Uri.parse('$baseUrl/athletes/$athleteId/password'),
          headers: await _headers(auth: true),
          body: jsonEncode({
            'currentPassword': currentPassword,
            'newPassword': newPassword,
          }),
        )
        .timeout(_timeout);

    if (response.statusCode == 401 || response.statusCode == 403) {
      throw const AuthException('Session expired. Please login again.');
    }

    final data = _decode(response);

    if (response.statusCode == 200 && data['success'] == true) {
      return;
    }

    throw Exception(data['message'] ?? 'Could not change your password');
  }

  // ---------------------------------------------------------------
  // Assessment history and leaderboard
  // ---------------------------------------------------------------

  /// The logged-in athlete's own assessments, newest first.
  static Future<List<Map<String, dynamic>>> getMyAssessments() async {
    final response = await http
        .get(
          Uri.parse('$baseUrl/assessments'),
          headers: await _headers(auth: true),
        )
        .timeout(_timeout);

    if (response.statusCode == 401 || response.statusCode == 403) {
      throw const AuthException('Session expired. Please login again.');
    }

    final data = _decode(response);

    if (response.statusCode == 200 && data['success'] == true) {
      final assessments = data['assessments'] as List<dynamic>;

      return assessments
          .map((item) => Map<String, dynamic>.from(item as Map))
          .toList();
    }

    throw Exception(data['message'] ?? 'Could not load your assessments');
  }

  /// Ranked athletes, best average score first. A null [sport] means all sports.
  static Future<List<Map<String, dynamic>>> getLeaderboard({
    String? sport,
  }) async {
    final query =
        sport == null ? '' : '?sport=${Uri.encodeQueryComponent(sport)}';

    final response = await http
        .get(
          Uri.parse('$baseUrl/leaderboard$query'),
          headers: await _headers(auth: true),
        )
        .timeout(_timeout);

    if (response.statusCode == 401 || response.statusCode == 403) {
      throw const AuthException('Session expired. Please login again.');
    }

    final data = _decode(response);

    if (response.statusCode == 200 && data['success'] == true) {
      final entries = data['leaderboard'] as List<dynamic>;

      return entries
          .map((item) => Map<String, dynamic>.from(item as Map))
          .toList();
    }

    throw Exception(data['message'] ?? 'Could not load the leaderboard');
  }

  // ---------------------------------------------------------------
  // Existing endpoints
  // ---------------------------------------------------------------

  static Future<List<Map<String, dynamic>>> getAthletes() async {
    final response = await http
        .get(Uri.parse('$baseUrl/athletes'), headers: await _headers(auth: true))
        .timeout(_timeout);

    final data = _decode(response);

    if (response.statusCode == 200 && data['success'] == true) {
      final athletes = data['athletes'] as List<dynamic>;

      return athletes
          .map((athlete) => Map<String, dynamic>.from(athlete as Map))
          .toList();
    }

    throw Exception(data['message'] ?? 'Could not retrieve athletes');
  }

  static Future<Map<String, dynamic>> createAssessment({
    required String athleteId,
    required String sport,
    String videoUrl = '',
  }) async {
    final response = await http
        .post(
          Uri.parse('$baseUrl/assessments'),
          headers: await _headers(auth: true),
          body: jsonEncode({
            'athleteId': athleteId,
            'sport': sport,
            'videoUrl': videoUrl,
          }),
        )
        .timeout(_timeout);

    final data = _decode(response);

    if (response.statusCode == 201 && data['success'] == true) {
      return data;
    }

    throw Exception(data['message'] ?? 'Assessment creation failed');
  }

  static Future<bool> checkBackend() async {
    try {
      final response = await http
          .get(Uri.parse('$baseUrl/health'))
          .timeout(const Duration(seconds: 5));

      return response.statusCode == 200;
    } catch (_) {
      return false;
    }
  }
}