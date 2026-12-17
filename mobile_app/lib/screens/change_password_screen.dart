import 'package:flutter/material.dart';

import '../services/api_service.dart';
import '../services/auth_flow.dart';
import '../services/validators.dart';
import '../widgets/app_text_field.dart';

/// Lets the logged-in athlete change their password.
class ChangePasswordScreen extends StatefulWidget {
  final String athleteId;

  const ChangePasswordScreen({super.key, required this.athleteId});

  @override
  State<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends State<ChangePasswordScreen> {
  final _formKey = GlobalKey<FormState>();

  final _currentController = TextEditingController();
  final _newController = TextEditingController();
  final _confirmController = TextEditingController();

  bool _isSaving = false;

  @override
  void dispose() {
    _currentController.dispose();
    _newController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSaving = true);

    try {
      await ApiService.changePassword(
        athleteId: widget.athleteId,
        currentPassword: _currentController.text,
        newPassword: _newController.text,
      );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Password changed successfully')),
      );

      Navigator.pop(context);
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
      appBar: AppBar(title: const Text('Change Password')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                AppTextField(
                  label: 'Current Password',
                  hint: 'Enter your current password',
                  icon: Icons.lock_outline,
                  obscureText: true,
                  controller: _currentController,
                  textInputAction: TextInputAction.next,
                  validator: (v) => Validators.requiredField(v, 'Current password'),
                ),
                const SizedBox(height: 18),
                AppTextField(
                  label: 'New Password',
                  hint: 'At least 6 characters',
                  icon: Icons.lock_reset,
                  obscureText: true,
                  controller: _newController,
                  textInputAction: TextInputAction.next,
                  validator: (value) {
                    final error = Validators.password(value);
                    if (error != null) return error;

                    if (value == _currentController.text) {
                      return 'New password must be different from the current one';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 18),
                AppTextField(
                  label: 'Confirm New Password',
                  hint: 'Re-enter the new password',
                  icon: Icons.lock_reset,
                  obscureText: true,
                  controller: _confirmController,
                  textInputAction: TextInputAction.done,
                  validator: (value) =>
                      Validators.confirmPassword(value, _newController.text),
                  onFieldSubmitted: (_) => _isSaving ? null : _save(),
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
                            'Change Password',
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