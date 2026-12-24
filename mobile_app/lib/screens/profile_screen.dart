import 'package:flutter/material.dart';

import '../models/athlete.dart';
import '../services/session_service.dart';
import 'assessment_history_screen.dart';
import 'change_password_screen.dart';
import 'edit_profile_screen.dart';
import 'login_screen.dart';

class ProfileScreen extends StatefulWidget {
  final Athlete athlete;

  const ProfileScreen({super.key, required this.athlete});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late Athlete _athlete;

  @override
  void initState() {
    super.initState();
    _athlete = widget.athlete;
  }

  Future<void> _editProfile() async {
    final updated = await Navigator.push<Athlete>(
      context,
      MaterialPageRoute(
        builder: (_) => EditProfileScreen(athlete: _athlete),
      ),
    );

    if (updated == null || !mounted) return;

    setState(() => _athlete = updated);

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Profile updated')),
    );
  }

  void _openAssessments() {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => const AssessmentHistoryScreen()),
    );
  }

  void _changePassword() {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ChangePasswordScreen(athleteId: _athlete.id),
      ),
    );
  }

  Future<void> _confirmLogout() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Logout'),
        content: const Text('Are you sure you want to logout?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Logout'),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    await SessionService.clear();

    if (!mounted) return;

    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (route) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    final athlete = _athlete;

    return Scaffold(
      appBar: AppBar(title: const Text('Athlete Profile')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            const CircleAvatar(
              radius: 48,
              backgroundColor: Color(0xFFE3F2FD),
              child: Icon(Icons.person, size: 55, color: Color(0xFF1565C0)),
            ),
            const SizedBox(height: 16),
            Text(
              athlete.name,
              style: const TextStyle(fontSize: 25, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 5),
            Text(
              athlete.sport,
              style: const TextStyle(color: Colors.grey, fontSize: 16),
            ),
            const SizedBox(height: 25),
            _InfoCard(
              icon: Icons.email_outlined,
              title: 'Email',
              value: athlete.email.isEmpty ? '-' : athlete.email,
            ),
            if (athlete.age != null)
              _InfoCard(
                icon: Icons.cake_outlined,
                title: 'Age',
                value: athlete.age.toString(),
              ),
            _InfoCard(
              icon: Icons.location_on_outlined,
              title: 'Location',
              value: athlete.location.isEmpty ? '-' : athlete.location,
            ),
            _InfoCard(
              icon: Icons.sports,
              title: 'Primary Sport',
              value: athlete.sport,
            ),
            _InfoCard(
              icon: Icons.analytics_outlined,
              title: 'Performance Score',
              value: athlete.performanceScore.toStringAsFixed(1),
            ),
            _InfoCard(
              icon: Icons.video_library_outlined,
              title: 'Assessments Completed',
              value: athlete.assessmentsCompleted.toString(),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: FilledButton.icon(
                onPressed: _editProfile,
                icon: const Icon(Icons.edit_outlined),
                label: const Text('Edit Profile'),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: OutlinedButton.icon(
                onPressed: _openAssessments,
                icon: const Icon(Icons.history),
                label: const Text('My Assessments'),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: OutlinedButton.icon(
                onPressed: _changePassword,
                icon: const Icon(Icons.lock_reset),
                label: const Text('Change Password'),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: OutlinedButton.icon(
                onPressed: _confirmLogout,
                icon: const Icon(Icons.logout),
                label: const Text('Logout'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String value;

  const _InfoCard({
    required this.icon,
    required this.title,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Row(
        children: [
          Icon(icon, color: const Color(0xFF1565C0)),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(color: Colors.grey, fontSize: 13),
                ),
                const SizedBox(height: 3),
                Text(
                  value,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 16,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}