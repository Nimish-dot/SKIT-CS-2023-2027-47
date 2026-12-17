import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/main.dart';
import 'package:mobile_app/services/session_service.dart';
import 'package:mobile_app/services/validators.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('SportsAI app loads', (WidgetTester tester) async {
    await tester.pumpWidget(const SportsAIApp());

    expect(find.text('SportsAI'), findsWidgets);
  });

  testWidgets('No saved session opens the login screen',
      (WidgetTester tester) async {
    await tester.pumpWidget(const SportsAIApp());
    await tester.pumpAndSettle();

    expect(find.text('Welcome Back'), findsOneWidget);
  });

  group('SessionService', () {
    test('save, read and clear the session', () async {
      expect(await SessionService.isLoggedIn(), false);

      await SessionService.save(athleteId: 'abc123', token: 'tok');
      expect(await SessionService.isLoggedIn(), true);
      expect(await SessionService.getAthleteId(), 'abc123');
      expect(await SessionService.getToken(), 'tok');

      await SessionService.clear();
      expect(await SessionService.isLoggedIn(), false);
      expect(await SessionService.getToken(), isNull);
    });
  });

  group('Validators', () {
    test('email', () {
      expect(Validators.email(''), isNotNull);
      expect(Validators.email('not-an-email'), isNotNull);
      expect(Validators.email('a@b.com'), isNull);
    });

    test('password', () {
      expect(Validators.password(''), isNotNull);
      expect(Validators.password('12345'), isNotNull);
      expect(Validators.password('123456'), isNull);
    });

    test('optionalAge', () {
      expect(Validators.optionalAge(null), isNull);
      expect(Validators.optionalAge(''), isNull);
      expect(Validators.optionalAge('19'), isNull);
      expect(Validators.optionalAge('4'), isNotNull);
      expect(Validators.optionalAge('101'), isNotNull);
      expect(Validators.optionalAge('abc'), isNotNull);
      expect(Validators.optionalAge('20.5'), isNotNull);
    });

    test('confirmPassword', () {
      expect(Validators.confirmPassword('', 'secret1'), isNotNull);
      expect(Validators.confirmPassword('secret2', 'secret1'), isNotNull);
      expect(Validators.confirmPassword('secret1', 'secret1'), isNull);
    });
  });
}