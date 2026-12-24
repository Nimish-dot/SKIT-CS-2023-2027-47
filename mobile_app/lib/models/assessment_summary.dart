/// One of the logged-in athlete's assessments (GET /api/assessments).
class AssessmentSummary {
  final String id;
  final String sport;

  /// pending, processing, completed or failed
  final String status;

  final double performanceScore;
  final String performanceLevel;
  final String feedback;
  final DateTime? createdAt;
  final DateTime? completedAt;

  const AssessmentSummary({
    required this.id,
    required this.sport,
    required this.status,
    required this.performanceScore,
    required this.performanceLevel,
    required this.feedback,
    this.createdAt,
    this.completedAt,
  });

  bool get isCompleted => status == 'completed';

  /// Text for the status shown in the app.
  String get statusLabel {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'processing':
        return 'Processing';
      case 'failed':
        return 'Failed';
      default:
        return 'Pending';
    }
  }

  factory AssessmentSummary.fromJson(Map<String, dynamic> json) {
    return AssessmentSummary(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      sport: (json['sport'] ?? '').toString(),
      status: (json['status'] ?? 'pending').toString(),
      performanceScore: ((json['performanceScore'] ?? 0) as num).toDouble(),
      performanceLevel: (json['performanceLevel'] ?? '').toString(),
      feedback: (json['feedback'] ?? '').toString(),
      createdAt: DateTime.tryParse((json['createdAt'] ?? '').toString()),
      completedAt: DateTime.tryParse((json['completedAt'] ?? '').toString()),
    );
  }
}