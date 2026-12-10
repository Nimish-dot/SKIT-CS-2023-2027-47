import 'package:shared_preferences/shared_preferences.dart';

/// Keeps the logged-in athlete's session on the device.
class SessionService {
  static const String _athleteIdKey = 'session_athlete_id';
  static const String _tokenKey = 'session_auth_token';

  static Future<void> save({required String athleteId, String? token}) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_athleteIdKey, athleteId);

    if (token != null && token.isNotEmpty) {
      await prefs.setString(_tokenKey, token);
    } else {
      await prefs.remove(_tokenKey);
    }
  }

  static Future<String?> getAthleteId() async {
    final prefs = await SharedPreferences.getInstance();
    final id = prefs.getString(_athleteIdKey);
    return (id == null || id.isEmpty) ? null : id;
  }

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_tokenKey);
  }

  static Future<bool> isLoggedIn() async => (await getAthleteId()) != null;

  /// Removes the session (logout or expired token).
  static Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_athleteIdKey);
    await prefs.remove(_tokenKey);
  }
}