import 'package:flutter/material.dart';

import '../models/athlete.dart';
import '../services/api_service.dart';
import '../services/auth_flow.dart';
import '../services/validators.dart';
import '../widgets/app_text_field.dart';

/// Lets the logged-in athlete change name, sport, location and age.
/// Pops with the updated [Athlete] when saved.
class EditProfileScreen extends StatefulWidget {
  final Athlete athlete;

  const EditProfileScreen({super.key, required this.athlete});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  static const List<String> _sports = [
    'Athletics',
    'Badminton',
    'Basketball',
    'Cricket',
    'Football',
  ];

  final _formKey = GlobalKey<FormState>();

  late final TextEditingController _nameController;
  late final TextEditingController _ageController;
  late final TextEditingController _locationController;
  late String _selectedSport;

  bool _isSaving = false;

  @override
  void initState() {
    super.initState();

    final athlete = widget.athlete;
    _nameController = TextEditingController(text: athlete.name);
    _ageController = TextEditingController(text: athlete.age?.toString() ?? '');
    _locationController = TextEditingController(text: athlete.location);
    _selectedSport = athlete.sport;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _ageController.dispose();
    _locationController.dispose();
    super.dispose();
  }

  /// The supported sports, plus the athlete's current sport if it is not
  /// one of them (so the dropdown always has a matching item).
  List<String> get _sportOptions {
    if (_sports.contains(widget.athlete.sport)) {
      return _sports;
    }
    return [..._sports, widget.athlete.sport];
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    final athlete = widget.athlete;
    final name = _nameController.text.trim();
    final location = _locationController.text.trim();
    final ageText = _ageController.text.trim();
    final age = ageText.isEmpty ? null : int.parse(ageText);

    final unchanged = name == athlete.name &&
        location == athlete.location &&
        age == athlete.age &&
        _selectedSport == athlete.sport;

    if (unchanged) {
      Navigator.pop(context);
      return;
    }

    setState(() => _isSaving = true);

    try {
      final json = await ApiService.updateAthlete(
        athleteId: athlete.id,
        name: name,
        sport: _selectedSport,
        location: location,
        age: age,
      );

      if (!mounted) return;

      Navigator.pop(context, Athlete.fromJson(json));
    } on AuthException catch (error) {
      if (!mounted) return;
      await AuthFlow.signOutToLogin(context, message: error.message);
    } catch (error) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(error.toString().replaceFirst('Exception: ', '')),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Edit Profile')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                AppTextField(
                  label: 'Full Name',
                  hint: 'Enter your full name',
                  icon: Icons.person_outline,
                  controller: _nameController,
                  textInputAction: TextInputAction.next,
                  validator: (v) => Validators.requiredField(v, 'Full name'),
                ),
                const SizedBox(height: 18),
                AppTextField(
                  label: 'Age',
                  hint: 'Enter your age (optional)',
                  icon: Icons.cake_outlined,
                  keyboardType: TextInputType.number,
                  controller: _ageController,
                  textInputAction: TextInputAction.next,
                  validator: Validators.optionalAge,
                ),
                const SizedBox(height: 18),
                AppTextField(
                  label: 'Location',
                  hint: 'Enter your city',
                  icon: Icons.location_on_outlined,
                  controller: _locationController,
                  textInputAction: TextInputAction.done,
                ),
                const SizedBox(height: 18),
                DropdownButtonFormField<String>(
                  initialValue: _selectedSport,
                  decoration: InputDecoration(
                    labelText: 'Primary Sport',
                    prefixIcon: const Icon(Icons.sports),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  items: _sportOptions
                      .map(
                        (sport) => DropdownMenuItem(
                          value: sport,
                          child: Text(sport),
                        ),
                      )
                      .toList(),
                  onChanged: _isSaving
                      ? null
                      : (value) {
                          if (value != null) {
                            setState(() => _selectedSport = value);
                          }
                        },
                ),
                const SizedBox(height: 8),
                Text(
                  'Your email address cannot be changed.',
                  style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                ),
                const SizedBox(height: 25),
                SizedBox(
                  height: 52,
                  child: ElevatedButton(
                    onPressed: _isSaving ? null : _save,
                    child: _isSaving
                        ? const SizedBox(
                            height: 22,
                            width: 22,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text(
                            'Save Changes',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}