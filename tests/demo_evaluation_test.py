"""평가 항목 답변 영상이 docs/평가항목.md, 스크립트, 음성과 어긋나지 않는지 확인한다."""

import os
import re
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDER = os.path.join(ROOT, "demo", "evaluation")
sys.path[:0] = [FOLDER, os.path.join(ROOT, "demo", "video")]

import build_evaluation  # noqa: E402
import script  # noqa: E402

try:
    import numpy as np
    import sound
except ImportError:  # 영상을 만들 때만 쓰는 패키지다
    np = sound = None


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
        return fh.read()


class QuestionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scenes = script.timeline()
        cls.asked = [scene for scene in cls.scenes if scene["question"]]

    def test_every_source_question_is_asked_word_for_word(self):
        source = re.findall(r"^### (\d-\d)\. (.+)$", read("docs/평가항목.md"), re.M)
        self.assertEqual(len(source), 19)
        self.assertEqual([(scene["id"], scene["question"]) for scene in self.asked], source)

    def test_group_names_match_the_source(self):
        self.assertEqual(dict(re.findall(r"^## 항목 (\d)\. (.+)$", read("docs/평가항목.md"), re.M)), script.GROUPS)

    def test_every_question_has_a_drawing_and_sound(self):
        code = "".join(read("demo/evaluation/" + name) for name in build_evaluation.CODE)
        for table in ("BODY", "HITS"):
            self.assertEqual(re.findall(r"^" + table + r"\['(\d-\d)'\]", code, re.M), list(script.ITEMS))

    def test_basis_files_exist(self):
        for scene in self.asked:
            for path in scene["basis"]:
                self.assertTrue(os.path.exists(os.path.join(ROOT, path)), path)

    def test_text_stays_long_enough_to_read(self):
        for scene in self.asked:
            self.assertGreaterEqual(scene["q"], len(scene["question"]) / script.READ_SPEED, scene["id"])
            ends = [line["at"] for line in scene["lines"][1:]] + [scene["dur"]]
            for line, end in zip(scene["lines"], ends):
                self.assertGreaterEqual(end - line["at"], len(line["text"]) / script.READ_SPEED, line["text"])


class FactTest(unittest.TestCase):
    """대본에 적은 숫자와 이름이 실제 스크립트와 기록에서 나온 값과 같다."""

    @classmethod
    def setUpClass(cls):
        cls.monitor = read("scripts/monitor.sh")
        cls.data = build_evaluation.build()

    def test_limits_are_constants_in_the_script(self):
        for line in ("readonly CPU_THRESHOLD=20", "readonly MEM_THRESHOLD=10", "readonly DISK_THRESHOLD=80", "readonly LOG_KEEP_FILES=10",
                     "readonly LOG_MAX_BYTES=$((10 * 1024 * 1024))", "(( size < LOG_MAX_BYTES )) && return 0"):
            self.assertIn(line, self.monitor)

    def test_fallback_order_of_port_check(self):
        body = self.monitor.split("is_port_listening() {")[1]
        self.assertLess(body.index("ss -tlnH"), body.index("netstat -tln"))
        self.assertLess(body.index("netstat -tln"), body.index("/dev/tcp/"))

    def test_old_port_rule_is_removed_only_after_verification(self):
        body = read("scripts/setup/01-ssh-firewall.sh").split("configure_ufw() {")[1]
        self.assertLess(body.index("if (( verified ))"), body.index("ufw delete allow 22/tcp"))

    def test_boot_steps_follow_the_recorded_order(self):
        words = ("User Account", "Environment", "Required Files", "Port", "Log Permission")
        self.assertEqual(len(self.data["boot"]), 5)
        for line, word in zip(self.data["boot"], words):
            self.assertIn(word, line)
            self.assertIn("[OK]", line)

    def test_recorded_numbers(self):
        self.assertEqual(self.data["grown"], ["4", "5"])
        self.assertEqual(len(self.data["kept"]), 10)
        self.assertEqual(len(self.data["ticks"]), 5)
        retention = read("scripts/log_retention.sh")
        self.assertIn('COMPRESS_AFTER_DAYS:-7}', retention)
        self.assertIn('DELETE_AFTER_DAYS:-30}', retention)


class VoiceTest(unittest.TestCase):
    def test_no_narration_overlaps_or_leaves_its_scene(self):
        scenes = script.timeline()
        voices = script.placed_voices(scenes)
        for (start, clip), (following, _) in zip(voices, voices[1:]):
            self.assertLessEqual(start + clip["seconds"], following)
        for scene in scenes:
            last = scene["lines"][-1]
            self.assertLessEqual(last["at"] + last["seconds"], scene["dur"])
            if scene["ask"]:
                self.assertLessEqual(scene["ask"]["at"] + scene["ask"]["seconds"], scene["q"])

    def test_script_changed_without_new_voice_is_rejected(self):
        name, ask, lines, basis = script.ITEMS["1-1"]
        changed = {**script.ITEMS, "1-1": (name, ask, [(lines[0][0], "음성을 만들지 않은 문장입니다."), *lines[1:]], basis)}
        original, script.ITEMS = script.ITEMS, changed
        try:
            with self.assertRaisesRegex(ValueError, "대본과 음성이 다릅니다"):
                script.timeline()
        finally:
            script.ITEMS = original

    def test_voice_folder_has_only_the_sentences_in_the_script(self):
        wanted = {script.clip_name(text) for text in script.spoken()}
        self.assertEqual(set(script.load_clips()), wanted)
        self.assertEqual({name for name in os.listdir(script.VOICE_DIR) if name.endswith(".ogg")}, wanted)


class PageTest(unittest.TestCase):
    def test_generated_pages_are_up_to_date(self):
        for name, render in build_evaluation.PAGES.items():
            self.assertTrue(read("demo/evaluation/" + name) == render(), "python3 demo/evaluation/build_evaluation.py 를 다시 실행하세요")

    def test_pages_link_to_each_other(self):
        for page in ("player", "video", "evaluation"):
            html = read("demo/{}/index.html".format(page))
            self.assertIn('href="https://github.com/newids/codyssey-b4-1"', html)
            for other in {"player", "video", "evaluation"} - {page}:
                self.assertIn('href="../{}/index.html"'.format(other), html)

    def test_recording_is_not_tracked(self):
        self.assertIn("demo/evaluation/*.mp4", read(".gitignore").splitlines())


@unittest.skipIf(np is None, "numpy가 없으면 소리 합성은 확인하지 않는다")
class SoundTest(unittest.TestCase):
    def test_every_cue_kind_is_known(self):
        code = "".join(read("demo/evaluation/part{}.js".format(i)) for i in range(1, 5))
        kinds = set(re.findall(r"\[[^\[\]']*,'([a-z]+)'", "\n".join(re.findall(r"^HITS.*$", code, re.M))))
        self.assertGreater(len(kinds), 8)
        for kind in kinds:
            self.assertTrue(np.isfinite(sound.make_effect(kind, 3, np.random.default_rng(1))).all(), kind)


if __name__ == "__main__":
    unittest.main()
