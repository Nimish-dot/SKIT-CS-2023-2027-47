/// One row of the leaderboard (GET /api/leaderboard).
class LeaderboardEntry {
  final int rank;
  final String id;
  final String name;
  final String sport;
  final String location;
  final double performanceScore;
  final int assessmentsCompleted;
  final bool isMe;

  const LeaderboardEntry({
    required this.rank,
    required this.id,
    required this.name,
    required this.sport,
    required this.location,
    required this.performanceScore,
    required this.assessmentsCompleted,
    required this.isMe,
  });

  factory LeaderboardEntry.fromJson(Map<String, dynamic> json) {
    return LeaderboardEntry(
      rank: ((json['rank'] ?? 0) as num).toInt(),
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      sport: (json['sport'] ?? '').toString(),
      location: (json['location'] ?? '').toString(),
      performanceScore: ((json['performanceScore'] ?? 0) as num).toDouble(),
      assessmentsCompleted: ((json['assessmentsCompleted'] ?? 0) as num).toInt(),
      isMe: json['isMe'] == true,
    );
  }
}