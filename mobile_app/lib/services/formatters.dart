/// Small text helpers for the screens.
class Formatters {
  static const List<String> _months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  /// 20 Dec 2026 (in the phone's local time), or "-" when there is no date.
  static String date(DateTime? value) {
    if (value == null) {
      return '-';
    }

    final local = value.toLocal();

    return '${local.day} ${_months[local.month - 1]} ${local.year}';
  }
}