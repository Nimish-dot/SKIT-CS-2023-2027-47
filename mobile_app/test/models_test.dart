import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_app/models/assessment_summary.dart';
import 'package:mobile_app/models/leaderboard_entry.dart';
import 'package:mobile_app/services/formatters.dart';

void main() {
  group('LeaderboardEntry.fromJson', () {
    test('reads every field', () {
      final entry = LeaderboardEntry.fromJson({
        'rank': 2,
        'id': 'abc',
        'name': 'Arjun Sharma',
        'sport': 'Cricket',
        'location': 'Jaipur',
        'performanceScore': 82,
        'assessmentsCompleted': 3,
        'isMe': true,
      });

      expect(entry.rank, 2);
      expect(entry.id, 'abc');
      expect(entry.name, 'Arjun Sharma');
      expect(entry.sport, 'Cricket');
      expect(entry.location, 'Jaipur');
      expect(entry.performanceScore, 82.0);
      expect(entry.assessmentsCompleted, 3);
      expect(entry.isMe, true);
    });

    test('uses safe defaults for missing values', () {
      final entry = LeaderboardEntry.fromJson({'name': 'A'});

      expect(entry.rank, 0);
      expect(entry.location, '');
      expect(entry.performanceScore, 0.0);
      expect(entry.assessmentsCompleted, 0);
      expect(entry.isMe, false);
    });

    test('accepts decimal scores', () {
      final entry = LeaderboardEntry.fromJson({'performanceScore': 91.5});

      expect(entry.performanceScore, 91.5);
    });
  });

  group('AssessmentSummary.fromJson', () {
    test('reads a completed assessment', () {
      final assessment = AssessmentSummary.fromJson({
        '_id': 'x1',
        'sport': 'Football',
        'status': 'completed',
        'performanceScore': 76,
        'performanceLevel': 'Good',
        'feedback': 'Keep it up',
        'createdAt': '2026-12-20T12:00:00.000Z',
        'completedAt': '2026-12-21T09:30:00.000Z',
      });

      expect(assessment.id, 'x1');
      expect(assessment.sport, 'Football');
      expect(assessment.isCompleted, true);
      expect(assessment.statusLabel, 'Completed');
      expect(assessment.performanceScore, 76.0);
      expect(assessment.performanceLevel, 'Good');
      expect(assessment.feedback, 'Keep it up');
      expect(assessment.createdAt, DateTime.utc(2026, 12, 20, 12));
      expect(assessment.completedAt, DateTime.utc(2026, 12, 21, 9, 30));
    });

    test('a new assessment is pending without dates', () {
      final assessment = AssessmentSummary.fromJson({
        '_id': 'x2',
        'sport': 'Cricket',
      });

      expect(assessment.status, 'pending');
      expect(assessment.statusLabel, 'Pending');
      expect(assessment.isCompleted, false);
      expect(assessment.createdAt, isNull);
      expect(assessment.completedAt, isNull);
    });

    test('status labels', () {
      String label(String status) =>
          AssessmentSummary.fromJson({'status': status}).statusLabel;

      expect(label('processing'), 'Processing');
      expect(label('failed'), 'Failed');
      expect(label('anything-else'), 'Pending');
    });

    test('an invalid date becomes null', () {
      final assessment = AssessmentSummary.fromJson({'createdAt': 'not a date'});

      expect(assessment.createdAt, isNull);
    });
  });

  group('Formatters.date', () {
    test('formats a date', () {
      expect(Formatters.date(DateTime(2026, 12, 20)), '20 Dec 2026');
      expect(Formatters.date(DateTime(2027, 1, 5)), '5 Jan 2027');
    });

    test('shows a dash when there is no date', () {
      expect(Formatters.date(null), '-');
    });
  });
}