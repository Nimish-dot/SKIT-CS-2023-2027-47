import unittest

from assessment import assess_performance
from scoring.sport_profiles import (
    EQUAL_WEIGHTS,
    SUPPORTED_SPORTS,
    get_sport_profile,
)


class TestSportProfiles(unittest.TestCase):

    def test_supported_sports_match_the_backend_list(self):
        self.assertEqual(
            list(SUPPORTED_SPORTS),
            ["Athletics", "Badminton", "Basketball", "Cricket", "Football"],
        )

    def test_every_profile_is_valid(self):
        for sport in SUPPORTED_SPORTS:
            with self.subTest(sport=sport):
                weights = get_sport_profile(sport)["weights"]

                self.assertEqual(set(weights), set(EQUAL_WEIGHTS))
                self.assertTrue(all(w > 0 for w in weights.values()))

    def test_no_sport_gives_equal_weights(self):
        profile = get_sport_profile()

        self.assertEqual(profile["sport"], "General")
        self.assertEqual(profile["weights"], EQUAL_WEIGHTS)

    def test_sport_name_is_not_case_sensitive(self):
        self.assertEqual(get_sport_profile("  cricket ")["sport"], "Cricket")
        self.assertEqual(get_sport_profile("FOOTBALL")["sport"], "Football")

    def test_unsupported_or_invalid_sport(self):
        for sport in ["Chess", "", "   ", 5, True, []]:
            with self.subTest(sport=sport):
                with self.assertRaises(ValueError):
                    get_sport_profile(sport)

    def test_profile_is_a_copy(self):
        profile = get_sport_profile("Cricket")
        profile["weights"]["speed"] = 999

        self.assertNotEqual(get_sport_profile("Cricket")["weights"]["speed"], 999)


class TestSportWeightedAssessment(unittest.TestCase):

    def test_without_a_sport_the_result_is_unchanged(self):
        result = assess_performance(80, 75, 90, 85)

        self.assertEqual(result["overallScore"], 82.5)
        self.assertNotIn("sport", result)

    def test_sport_is_added_to_the_result(self):
        self.assertEqual(assess_performance(80, 75, 90, 85, sport="cricket")["sport"], "Cricket")

    def test_cricket_rewards_accuracy(self):
        # accuracy weight 4 of 10: (60*2 + 60*2 + 100*4 + 60*2) / 10 = 76
        self.assertEqual(
            assess_performance(60, 60, 100, 60, sport="Cricket")["overallScore"], 76
        )

    def test_athletics_rewards_speed(self):
        # speed weight 4 of 10: (100*4 + 60*1 + 60*2 + 60*3) / 10 = 76
        self.assertEqual(
            assess_performance(100, 60, 60, 60, sport="Athletics")["overallScore"], 76
        )

    def test_badminton_rewards_agility(self):
        # agility weight 4 of 10: (60*2 + 100*4 + 60*2 + 60*2) / 10 = 76
        self.assertEqual(
            assess_performance(60, 100, 60, 60, sport="Badminton")["overallScore"], 76
        )

    def test_same_metrics_score_differently_by_sport(self):
        athletics = assess_performance(100, 20, 60, 60, sport="Athletics")["overallScore"]
        badminton = assess_performance(100, 20, 60, 60, sport="Badminton")["overallScore"]

        self.assertGreater(athletics, badminton)

    def test_unsupported_sport_is_rejected(self):
        with self.assertRaises(ValueError):
            assess_performance(80, 75, 90, 85, sport="Chess")


if __name__ == "__main__":
    unittest.main()