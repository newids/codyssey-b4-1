"""가이드 영상의 소리(demo/video/narration.py, sound.py)가 화면과 맞는지 확인한다."""

import os
import re
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIDEO = os.path.join(ROOT, "demo", "video")
sys.path.insert(0, VIDEO)

import narration  # noqa: E402

try:
    import numpy as np
    import sound
except ImportError:  # 영상을 만들 때만 쓰는 패키지다
    np = sound = None


def read_scenes():
    """timeline.js에서 장면별 (시작 시각, 길이)를 읽는다."""
    with open(os.path.join(VIDEO, "timeline.js"), encoding="utf-8") as fh:
        found = re.findall(r"name:'([^']+)'.*?\bdur:([\d.]+)", fh.read().split("const SCENES=[")[1])
    scenes, start = {}, 0.0
    for name, length in found:
        scenes[name] = (start, float(length))
        start += float(length)
    return scenes


class NarrationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scenes = read_scenes()
        cls.starts = {name: start for name, (start, _) in cls.scenes.items()}

    def test_every_scene_has_narration(self):
        self.assertEqual(list(self.scenes), list(dict.fromkeys(scene for scene, _, _ in narration.SCRIPT)))

    def test_clips_match_script_and_do_not_overlap(self):
        self.assertEqual(len(narration.timeline(self.starts)), len(narration.SCRIPT))

    def test_narration_ends_inside_its_scene(self):
        for (scene, at, text), clip in zip(narration.SCRIPT, narration.load_clips()):
            with self.subTest(text=text):
                self.assertLessEqual(at + clip["seconds"], self.scenes[scene][1])

    def test_clip_files_exist(self):
        for clip in narration.load_clips():
            self.assertTrue(os.path.getsize(os.path.join(narration.VOICE_DIR, clip["file"])))

    def test_overlapping_narration_is_rejected(self):
        with self.assertRaises(ValueError):
            narration.timeline(dict.fromkeys(self.starts, 0.0))


@unittest.skipIf(np is None, "numpy가 없으면 소리 합성은 확인하지 않는다")
class SoundTest(unittest.TestCase):
    def test_every_cue_kind_makes_finite_sound(self):
        with open(os.path.join(VIDEO, "cues.js"), encoding="utf-8") as fh:
            quoted = set(re.findall(r"'([a-z]+)'", fh.read()))
        kinds = {"key", "ok", "error", "blip", "pop", "thud", "drop", "warn", "clock", "chime", "dock", "shimmer", "move", "whoosh", "riser"}
        self.assertLessEqual(kinds, quoted)
        for kind in kinds:
            wave = sound.make_effect(kind, 3, np.random.default_rng(1))
            self.assertTrue(np.isfinite(wave).all() and 0.05 < np.abs(wave).max() < 1.5, kind)

    def test_unknown_effect_is_rejected(self):
        with self.assertRaises(ValueError):
            sound.make_effect("nope", 0, np.random.default_rng(1))

    def test_music_is_lowered_while_speaking(self):
        gain = sound.duck([(1.0, {"seconds": 1.0})], 4 * sound.RATE, 0.4)
        self.assertAlmostEqual(gain[int(1.5 * sound.RATE)], 0.4)
        self.assertEqual((gain[0], gain[-1]), (1.0, 1.0))

    def test_last_bar_starts_when_the_title_stops(self):
        for finale in (120.0, 154.1, 199.9):
            bars, seconds = sound.tempo(finale)
            self.assertAlmostEqual(bars * seconds, finale)
            self.assertAlmostEqual(seconds, sound.BAR_SECONDS, delta=0.1)

    def test_mix_covers_every_scene(self):
        self.assertEqual(list(sound.MIX), list(read_scenes()))


if __name__ == "__main__":
    unittest.main()
