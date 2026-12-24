"""재생기와 모션 그래픽의 내용이 docs/evidence, demo/capture 원본과 같은지 확인한다."""

import os
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for folder in ("demo", "demo/player", "demo/video"):
    sys.path.insert(0, os.path.join(ROOT, folder))

import build_guide  # noqa: E402
import build_player  # noqa: E402
import evidence  # noqa: E402
import scenario  # noqa: E402


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
        return fh.read()


class PlayerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = scenario.build()
        cls.chapters = [c for p in cls.data["programs"] for c in p["chapters"]]

    def test_covers_every_demo_question(self):
        """평가 항목 1-1부터 1-8까지 순서대로 있고 답안도 있다."""
        numbers = [c["no"] for c in self.data["programs"][0]["chapters"]]
        self.assertEqual(numbers, ["1-{}".format(i) for i in range(1, 9)])
        self.assertTrue(all(self.data["questions"][no]["a"] for no in numbers))

    def test_every_output_line_exists_in_its_source(self):
        for chapter in self.chapters:
            for cmd in chapter["cmds"]:
                source = {line.rstrip() for line in evidence.read_lines(cmd["src"])}
                for line in cmd["out"].splitlines():
                    with self.subTest(command=cmd["line"], line=line):
                        self.assertIn(line.rstrip(), source)

    def test_steps_only_reveal_more_output(self):
        """단계가 진행될수록 출력이 늘기만 하고, 마지막에는 모두 보인다."""
        for chapter in self.chapters:
            for cmd in chapter["cmds"]:
                shown = [step["n"] for step in cmd["steps"]]
                self.assertEqual(shown, sorted(shown), cmd["line"])
                self.assertEqual(shown[-1], len(cmd["out"].splitlines()), cmd["line"])

    def test_generated_page_is_up_to_date(self):
        self.assertTrue(read("demo/player/index.html") == build_player.render(), "python3 demo/player/build_player.py 를 다시 실행하세요")


class GuideTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build_guide.build()

    def test_cron_adds_one_line_per_minute(self):
        times = [row["time"] for row in self.data["rows"] if row["by"] == "cron"]
        self.assertEqual(times, ["13:46:02", "13:47:02", "13:48:02"])

    def test_boot_has_five_checks_and_eight_proofs(self):
        self.assertEqual((len(self.data["boot"]), len(self.data["proofs"])), (5, 8))

    def test_rotation_keeps_ten_files_and_drops_the_oldest(self):
        before, after = self.data["rotate"]["before"], self.data["rotate"]["after"]
        self.assertEqual((len(before), len(after)), (10, 10))
        self.assertEqual(set(before) - set(after), {min(set(before) - {"monitor.log"})})

    def test_uses_every_requested_recipe(self):
        shots = read("demo/video/shots.js") + read("demo/video/steps.js")
        for recipe in ("element-body-moves", "glass-pill-dictation-typing", "graze-face-tour", "integration-hub-map",
                       "list-stack-press", "typewriter-moves", "vertical-word-roll-blur-cycle", "word-relay-filmstrip"):
            self.assertIn(recipe, shots)

    def test_generated_page_is_up_to_date(self):
        self.assertTrue(read("demo/video/index.html") == build_guide.render(), "python3 demo/video/build_guide.py 를 다시 실행하세요")


class LinkTest(unittest.TestCase):
    REPO = 'href="https://github.com/newids/codyssey-b4-1"'

    def test_player_links_to_film_and_repository(self):
        page = read("demo/player/index.html")
        self.assertIn('href="../video/index.html"', page)
        self.assertIn(self.REPO, page)

    def test_film_links_to_player_and_repository(self):
        page = read("demo/video/index.html")
        self.assertIn('href="../player/index.html"', page)
        self.assertIn(self.REPO, page)


class EvidenceTest(unittest.TestCase):
    def test_missing_line_is_an_error(self):
        with self.assertRaises(evidence.EvidenceError):
            evidence.pick("01-sshd-config.txt", "이런 줄은 없다")


if __name__ == "__main__":
    unittest.main()
