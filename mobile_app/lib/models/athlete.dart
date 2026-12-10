class Athlete {
  final String id;
  final String name;
  final String email;
  final String sport;
  final String location;
  final int? age;
  final double performanceScore;
  final int assessmentsCompleted;

  const Athlete({
    this.id = '',
    required this.name,
    this.email = '',
    required this.sport,
    required this.location,
    this.age,
    required this.performanceScore,
    required this.assessmentsCompleted,
  });

  /// Builds an [Athlete] from the backend JSON (`athlete` object).
  factory Athlete.fromJson(Map<String, dynamic> json) {
    return Athlete(
      id: (json['_id'] ?? json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      email: (json['email'] ?? '').toString(),
      sport: (json['sport'] ?? '').toString(),
      location: (json['location'] ?? '').toString(),
      age: json['age'] == null ? null : (json['age'] as num).toInt(),
      performanceScore: ((json['performanceScore'] ?? 0) as num).toDouble(),
      assessmentsCompleted: ((json['assessmentsCompleted'] ?? 0) as num).toInt(),
    );
  }
}