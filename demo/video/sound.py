"""가이드 영상의 소리: 배경 음악과 효과음을 합성하고 나레이션과 섞는다. numpy와 ffmpeg가 필요하다.

외부 음원은 쓰지 않는다. 난수 씨앗을 고정하므로 결과가 항상 같다.
- 음악: G장조 네 화음을 반복하며, 단계를 마칠 때마다 악기를 하나씩 더한다.
- 효과음: 음 높이를 모두 음악과 같은 음계에서 골라 서로 부딪히지 않게 한다.
- 말하는 동안에는 음악과 효과음을 줄인다.
"""

import os
import subprocess
from functools import lru_cache

import numpy as np

import narration

RATE = 48000
SEED = 5
BAR_SECONDS = 2.5  # 한 마디 길이의 기준(96 BPM, 4박). 끝말에 마디가 맞도록 조금 늘이거나 줄인다.
FADE_IN, FADE_OUT = 1.2, 2.8
LOUDNESS = -16.0  # LUFS
MUSIC_GAIN, EFFECT_GAIN, VOICE_GAIN = 0.30, 0.34, 1.0
MUSIC_DUCK, EFFECT_DUCK = 0.42, 0.6  # 말하는 동안의 크기 배율

CHORDS = ((31, (55, 59, 62, 64)), (40, (55, 59, 64, 66)), (36, (55, 60, 64, 67)), (38, (54, 57, 62, 64)))
SCALE = (74, 76, 79, 81, 83, 86, 88, 91, 93, 95, 98)  # G장조 5음 음계
ARP = (0, 2, 1, 3, 2, 1, 3, 2)
LAYERS = ("pad", "arp", "bass", "kick", "hat", "bell")
# 장면별 악기 크기 (LAYERS 순서)
MIX = {
    "소개": (0.8, 0.0, 0.0, 0.0, 0.0, 0.6),
    "Step 1": (0.8, 0.6, 0.0, 0.0, 0.0, 0.0),
    "Step 2": (0.8, 0.8, 0.7, 0.0, 0.0, 0.0),
    "Step 3": (0.8, 0.8, 0.8, 0.6, 0.0, 0.0),
    "Step 4": (0.8, 0.9, 0.9, 0.7, 0.5, 0.0),
    "둘러보기": (1.0, 0.4, 0.5, 0.0, 0.0, 1.0),
    "Step 5": (0.8, 0.9, 0.9, 0.8, 0.8, 0.0),
    "로그 회전": (0.9, 0.7, 0.9, 0.6, 0.6, 0.0),
    "연결": (0.9, 0.8, 0.9, 0.8, 0.6, 0.5),
    "결과": (0.8, 1.0, 1.0, 0.9, 0.8, 0.3),
    "요약": (1.0, 1.0, 1.0, 0.9, 0.8, 0.8),
    "완성": (1.0, 0.5, 0.7, 0.0, 0.0, 1.0),
}


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def times(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def soften(wave, attack=0.004, release=0.02):
    """양 끝을 부드럽게 해서 딱 하는 잡음을 막는다."""
    t = np.arange(len(wave)) / RATE
    return wave * np.minimum(1, t / attack) * np.minimum(1, (t[-1] - t) / release)


def band(noise, low, high):
    """잡음에서 low~high Hz 부근만 남긴다."""
    size = 2 ** int(np.ceil(np.log2(len(noise))))
    freq = np.fft.rfftfreq(size, 1 / RATE)
    shape = 1 / (1 + (low / np.maximum(freq, 1)) ** 4) / (1 + (freq / high) ** 4)
    return np.fft.irfft(np.fft.rfft(noise, size) * shape, size)[:len(noise)]


def glide(start, end, seconds, bend=1.0):
    """음 높이가 start에서 end로 미끄러지는 사인파"""
    p = np.linspace(0, 1, int(seconds * RATE)) ** bend
    return np.sin(2 * np.pi * np.cumsum(start * (end / start) ** p) / RATE)


@lru_cache(maxsize=None)
def bell(midi, seconds=1.6):
    t, f = times(seconds), hz(midi)
    return soften(np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 9) * np.sin(2 * np.pi * f * 3 * t)) * np.exp(-t * 3.4))


@lru_cache(maxsize=None)
def pluck(midi, seconds=0.7):
    t, f = times(seconds), hz(midi)
    return soften(sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (5 + 4 * k)) / k ** 1.5 for k in (1, 2, 3, 4)))


def mixdown(length, notes):
    """[(시각, 소리, 크기, 좌우 위치 -1~1), ...]를 스테레오 한 줄로 더한다."""
    track = np.zeros((2, length))
    for at, wave, gain, pan in notes:
        start = int(at * RATE)
        wave = wave[:max(0, length - start)]
        angle = (pan + 1) * np.pi / 4
        track[0, start:start + len(wave)] += wave * gain * np.cos(angle)
        track[1, start:start + len(wave)] += wave * gain * np.sin(angle)
    return track


def reverb(track, rng, seconds, wet):
    t = times(seconds)
    size = 2 ** int(np.ceil(np.log2(track.shape[1] + len(t))))  # FFT가 빠른 길이
    result = []
    for channel in track:
        room = band(rng.standard_normal(len(t)), 200, 5000) * np.exp(-t * 6 / seconds)
        room = room / np.sqrt(np.sum(room ** 2))
        tail = np.fft.irfft(np.fft.rfft(channel, size) * np.fft.rfft(room, size), size)[:len(channel)]
        result.append(channel + tail * wet)
    return np.array(result)


# ---------- 배경 음악 ----------

def tempo(finale):
    """끝말이 멈추는 순간에 마지막 마디가 시작하도록 (마디 수, 마디 길이)를 정한다."""
    bars = round(finale / BAR_SECONDS)
    return bars, finale / bars


def chord_at(bar, final_bar):
    if bar >= final_bar:
        return CHORDS[0]
    return CHORDS[3] if bar >= final_bar - 2 else CHORDS[bar % 4]


@lru_cache(maxsize=None)
def pad_note(midi, seconds):
    t = times(seconds)
    wave = sum(np.sin(2 * np.pi * hz(midi) * k * (1 + d) * t + k + 90 * d) / k ** 2
               for k in (1, 2, 3, 4, 5) for d in (-0.0022, 0.0019))
    return soften(wave, attack=0.8, release=1.1)


def kick_drum():
    return soften(glide(120, 46, 0.26, 0.35) * np.exp(-times(0.26) * 13))


def hat(rng):
    return soften(band(rng.standard_normal(int(0.06 * RATE)), 7000, 15000) * np.exp(-times(0.06) * 70), 0.001, 0.01)


def compose(duration, finale, rng):
    """악기별 음표 목록을 만든다."""
    final_bar, bar_time = tempo(finale)
    beat_time = bar_time / 4
    notes = {name: [] for name in LAYERS}
    kick = kick_drum()
    for bar in range(int(np.ceil(duration / bar_time))):
        start, (root, tones), last = bar * bar_time, chord_at(bar, final_bar), bar >= final_bar
        for i, tone in enumerate(tones):
            notes["pad"].append((start, pad_note(tone, bar_time + 1.0), 0.085, (i - 1.5) * 0.4))
        notes["bell"] += [(start + beat_time * beat, bell(tones[pick] + 24), 0.10, side)
                          for beat, pick, side in ((0, 3, -0.4), (1.5, 1, 0.4), (3, 2, 0.1))[:3 if bar % 2 == 0 else 1]]
        t = times(bar_time * 0.45)
        tone = soften((np.sin(2 * np.pi * hz(root) * t) + 0.35 * np.sin(4 * np.pi * hz(root) * t)) * np.exp(-t * 1.8), 0.01, 0.08)
        notes["bass"] += [(start + beat_time * beat, tone, gain, 0) for beat, gain in ((0, 0.34), (2.5, 0.24))[:1 if last else 2]]
        if last:
            continue
        for i, pick in enumerate(ARP):
            accent = 1.0 if i % 4 == 0 else 0.7
            wave, at, side = pluck(tones[pick] + 12), start + i * beat_time / 2, 0.35 if i % 2 else -0.35
            notes["arp"] += [(at, wave, 0.12 * accent, side), (at + beat_time * 0.75, wave, 0.04 * accent, -side)]
        notes["kick"] += [(start + beat_time * beat, kick, 0.42, 0) for beat in (0, 2)]
        notes["hat"] += [(start + beat_time * (i + 0.5), hat(rng), 0.10 if i % 2 else 0.07, 0.2) for i in range(4)]
    return {name: [note for note in part if note[0] < duration] for name, part in notes.items()}


def layer_gain(layer, scenes, length, mix):
    """장면이 바뀔 때 악기 크기를 서서히 옮긴다."""
    index = LAYERS.index(layer)
    points = [(0.0, mix[scenes[0]["name"]][index])]
    for before, scene in zip(scenes, scenes[1:]):
        points += [(scene["at"] - 0.3, mix[before["name"]][index]), (scene["at"] + 1.2, mix[scene["name"]][index])]
    return np.interp(np.arange(length) / RATE, *zip(*points))


def music(scenes, duration, finale, rng, mix=MIX):
    length = int(duration * RATE)
    parts = compose(duration, finale, rng)
    dry = sum(mixdown(length, parts[name]) * layer_gain(name, scenes, length, mix) for name in ("bass", "kick", "hat"))
    wet = sum(mixdown(length, parts[name]) * layer_gain(name, scenes, length, mix) for name in ("pad", "arp", "bell"))
    return dry + reverb(wet, rng, 2.2, 0.5)


# ---------- 효과음 ----------

def make_effect(kind, n, rng):
    """효과음 하나를 만든다. n이 커질수록 음이 높다."""
    note = SCALE[n % len(SCALE)]
    noise = lambda seconds: rng.standard_normal(int(seconds * RATE))  # noqa: E731
    if kind == "key":
        t = times(0.035)
        click = band(noise(0.035), 1500 + 500 * rng.random(), 6500) * np.exp(-t * 170)
        return soften(click * 0.8 + 0.12 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 110), 0.0008, 0.005) * (0.35 + 0.15 * rng.random())
    if kind == "ok":
        return np.concatenate([soften(pluck(79, 0.09)), pluck(86, 0.4)]) * 0.30
    if kind == "error":
        return np.concatenate([soften(pluck(55, 0.14)), pluck(50, 0.45)]) * 0.75
    if kind == "blip":
        return pluck(note, 0.22) * 0.22
    if kind == "pop":
        return soften(glide(hz(note) * 0.35, hz(note) * 0.5, 0.11, 0.6) * np.exp(-times(0.11) * 24)) * 0.55
    if kind == "thud":
        t = times(0.22)
        return soften(glide(170 + 8 * n, 75, 0.22, 0.4) * np.exp(-t * 19) + 0.25 * band(noise(0.22), 300, 1800) * np.exp(-t * 60)) * 0.7
    if kind == "drop":
        return soften(glide(hz(67), hz(43), 0.42, 0.8) * np.exp(-times(0.42) * 5)) * 0.42
    if kind == "warn":
        beep = soften(pluck(62, 0.16) + 0.6 * pluck(61, 0.16))
        return np.concatenate([beep, np.zeros(int(0.05 * RATE)), beep]) * 0.42
    if kind == "clock":
        t = times(0.06)
        wood = np.sin(2 * np.pi * (1500 if n else 1900) * t) * np.exp(-t * 95)
        return soften(wood + 0.3 * band(noise(0.06), 2000, 7000) * np.exp(-t * 200), 0.001) * 0.38
    if kind == "chime":
        return bell(SCALE[n % len(SCALE)]) * 0.34
    if kind == "dock":
        low, high = make_effect("thud", 0, rng), bell(SCALE[n]) * 0.34
        return high + np.pad(low, (0, len(high) - len(low)))
    if kind == "shimmer":
        return mixdown(int(2.2 * RATE), [(i * 0.07, bell(m), 0.26, -1) for i, m in enumerate(SCALE[:8])])[0]
    if kind in ("move", "whoosh", "riser"):
        seconds, low, high, peak, gain = {"move": (0.4, 500, 1800, 0.4, 0.9), "whoosh": (0.85, 250, 1500, 0.45, 1.5),
                                          "riser": (1.1, 500, 3000, 0.92, 1.0)}[kind]
        p = np.linspace(0, 1, int(seconds * RATE))
        dark, bright = band(noise(seconds), low, high), band(noise(seconds), high, high * 2.5)
        shape = np.where(p < peak, (p / peak) ** 2, ((1 - p) / (1 - peak)) ** 1.5)
        return soften((dark * (1 - p * 0.5) + bright * p * 0.5) * shape) * gain
    raise ValueError("모르는 효과음입니다: " + kind)


def effects(cues, duration, rng):
    notes = [(cue["t"], make_effect(cue["kind"], cue["n"], rng), cue["g"], ((i * 7) % 5 - 2) * 0.12) for i, cue in enumerate(cues)]
    return reverb(mixdown(int(duration * RATE), notes), rng, 0.9, 0.22)


# ---------- 나레이션과 섞기 ----------

def read_clip(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", os.path.join(narration.VOICE_DIR, name), "-af", "highpass=f=80",
                          "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], check=True, capture_output=True).stdout
    wave = np.frombuffer(raw, dtype="<f4").astype(float)
    loud = np.abs(wave) > 0.05 * np.abs(wave).max()
    return wave * 0.13 / np.sqrt(np.mean(wave[loud] ** 2))  # 문장마다 크기를 맞춘다


def duck(placed, length, depth):
    """말하는 동안 depth까지 내려가고 끝나면 천천히 돌아오는 크기 곡선"""
    gain, t = np.ones(length), np.arange(length) / RATE
    for start, clip in placed:
        end = start + clip["seconds"]
        near = slice(max(0, int((start - 0.3) * RATE)), int((end + 0.8) * RATE))
        curve = np.interp(t[near], [start - 0.25, start, end, end + 0.7], [1, depth, depth, 1])
        gain[near] = np.minimum(gain[near], curve)
    return gain


def render(film, placed=None, mix=MIX):
    """film: {scenes: [{name, at}], cues, duration, finale}. 음악, 효과음, 나레이션을 따로 돌려준다.

    placed: [(시각, {file, seconds})]. 없으면 가이드 영상의 대본을 쓴다. mix: 장면별 악기 크기
    """
    duration, rng = film["duration"], np.random.default_rng(SEED)
    length = int(duration * RATE)
    if placed is None:
        placed = narration.timeline({scene["name"]: scene["at"] for scene in film["scenes"]})
    t = np.arange(length) / RATE
    edges = np.minimum(1, t / FADE_IN) * np.minimum(1, (duration - t) / FADE_OUT)
    return {
        "music": music(film["scenes"], duration, film["finale"], rng, mix) * MUSIC_GAIN * duck(placed, length, MUSIC_DUCK) * edges,
        "effects": effects(film["cues"], duration, rng) * EFFECT_GAIN * duck(placed, length, EFFECT_DUCK),
        "voice": mixdown(length, [(at, read_clip(clip["file"]), VOICE_GAIN * np.sqrt(2), 0) for at, clip in placed]),
    }


def encode(track, path, options):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-i", "-", *options, path],
                   input=track.T.astype("<f4").tobytes(), check=True)


def loudness(track):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-i", "-", "-af", "ebur128",
                          "-f", "null", "-"], input=track.T.astype("<f4").tobytes(), check=True, capture_output=True).stderr.decode()
    return float(log.rsplit("I:", 1)[1].split("LUFS")[0])


def write(film, path, placed=None, mix=MIX):
    """완성한 소리를 LOUDNESS에 맞춰 AAC로 저장한다."""
    track = sum(render(film, placed, mix).values())
    gain = LOUDNESS - loudness(track)
    level = "volume={:.2f}dB,alimiter=limit=0.8:level=false".format(gain)
    encode(track, path, ["-af", level, "-ar", str(RATE), "-c:a", "aac", "-b:a", "160k"])
