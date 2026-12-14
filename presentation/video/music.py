"""Original background score for the BatchWise intro (no vocals, no samples): soft piano + warm pad,
building from a reflective opening to an uplifting finish. Timing follows the scene table in index.html.
Usage: python3 music.py out.wav [seconds]"""
import sys
import wave
import numpy as np

SR = 44100
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 122.0
N = int(SR * DUR)
rng = np.random.default_rng(3)
mix_l = np.zeros(N)
mix_r = np.zeros(N)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, start, gain=1.0, pan=0.0):
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    mix_l[i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2)
    mix_r[i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2)


def piano(m, dur=2.8, vel=0.5):
    t = np.arange(int(SR * dur)) / SR
    f = midi(m)
    s = np.zeros_like(t)
    for h, a in [(1, 1.0), (2, 0.42), (3, 0.18), (4, 0.09), (5, 0.04)]:
        s += a * np.sin(2 * np.pi * f * h * t * (1 + 0.0004 * h)) * np.exp(-t * (1.2 + 0.9 * h))
    att = np.minimum(t / 0.006, 1)
    rel = np.minimum((dur - t) / 0.4, 1)
    return s * att * rel * vel * 0.35


def pad(ms, dur, vel=0.3):
    t = np.arange(int(SR * dur)) / SR
    s = np.zeros_like(t)
    for m in ms:
        for det in (-0.07, 0.0, 0.07):
            f = midi(m) * 2 ** (det / 12)
            # soft saw-ish: a few odd/even harmonics, gently rolled off
            for h in range(1, 6):
                s += np.sin(2 * np.pi * f * h * t + h) / (h ** 1.6)
    env = np.minimum(t / 1.6, 1) * np.minimum((dur - t) / 1.6, 1)
    trem = 1 + 0.06 * np.sin(2 * np.pi * 0.18 * t)
    return s * env * trem * vel * 0.03 / max(1, len(ms))


def kick(vel=0.5):
    t = np.arange(int(SR * 0.45)) / SR
    f = 48 + 70 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * vel


def shaker(vel=0.12):
    t = np.arange(int(SR * 0.09)) / SR
    n = rng.standard_normal(len(t))
    n = np.diff(np.concatenate([[0], n]))  # crude high-pass
    return n * np.exp(-t * 55) * vel


def swell(dur, vel=0.12):
    t = np.arange(int(SR * dur)) / SR
    n = rng.standard_normal(len(t))
    # smooth noise riser
    k = np.ones(40) / 40
    n = np.convolve(n, k, mode='same')
    return n * (t / dur) ** 2.5 * vel * 6


# chords (MIDI roots in octave 3/4)
Am = [57, 60, 64]; F = [53, 57, 60]; C = [48, 52, 55, 60]; G = [55, 59, 62]; Em = [52, 55, 59]; Dm = [50, 53, 57]
BEAT = 60 / 76  # 76 bpm
BAR = BEAT * 4

# Part A (0-47 s): reflective, Am F C G, sparse piano
progA = [Am, F, C, G]
t = 0.0
bar = 0
while t < 54.5:
    ch = progA[bar % 4]
    add(pad([m - 12 for m in ch[:1]] + ch, BAR + 1.6, 0.9 if t > 4 else 0.6), t)
    notes = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12]
    for i, m in enumerate(notes):
        if t > 3 and (i % 2 == 0 or t > 21):
            add(piano(m, 3.0, 0.45 if i == 0 else 0.3), t + i * BEAT, pan=(-0.3 if i % 2 else 0.3))
    if t > 21:
        add(piano(ch[0] - 12, 3.4, 0.35), t)
    t += BAR
    bar += 1

# Lift into the friend / BatchWise reveal
add(swell(4.0, 0.05), 50.6)
add(kick(0.55), 54.6)
add(pad([48, 55, 60, 64, 67], 5, 1.2), 54.6)
add(piano(72, 4, 0.5), 54.6); add(piano(76, 4, 0.4), 54.9); add(piano(79, 4, 0.35), 55.2)

# Part B (58-106 s): hopeful C G Am F with 8th-note arpeggios and light rhythm
progB = [C, G, Am, F]
t = 58.0
bar = 0
while t < 106:
    ch = progB[bar % 4]
    full = t > 70
    add(pad([ch[0] - 12] + ch, BAR + 1.6, 1.0 if full else 0.8), t)
    add(piano(ch[0] - 12, 3.0, 0.4), t)
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12]
    for i, m in enumerate(arp):
        add(piano(m, 1.8, 0.26 if i % 2 else 0.34), t + i * BEAT / 2, pan=(-0.35 if i % 2 else 0.35))
    if full:
        for b in range(4):
            add(kick(0.42 if b % 2 == 0 else 0.0), t + b * BEAT)
        for e in range(8):
            add(shaker(0.05 if e % 2 else 0.03), t + e * BEAT / 2, pan=0.4)
    t += BAR
    bar += 1

# Finale (106-122 s): brand reveal swell, big chords, resolve to C
add(swell(2.5, 0.05), 103.6)
add(kick(0.6), 106.0)
fin = [(106.0, F), (106.0 + BAR, G), (106.0 + 2 * BAR, C)]
for st, ch in fin:
    add(pad([ch[0] - 12] + ch + [ch[1] + 12], BAR + 2.5 if ch is not C else 9, 1.3), st)
    for i, m in enumerate([ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24]):
        add(piano(m, 3.5, 0.32), st + i * BEAT / 2, pan=(-0.3 if i % 2 else 0.3))
add(kick(0.5), 117.2)
for i, m in enumerate([72, 76, 79, 84]):
    add(piano(m, 5.5, 0.38), 117.2 + i * 0.12)
add(piano(48, 6, 0.45), 117.2)


# Reverb: FFT convolution with a decaying stereo noise impulse
def reverb(x, seed):
    r = np.random.default_rng(seed)
    L = int(SR * 2.6)
    ir = r.standard_normal(L) * np.exp(-np.arange(L) / SR * 2.6)
    ir[0] = 0
    n = 1 << int(np.ceil(np.log2(len(x) + L)))
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    return y / np.sqrt(np.sum(ir ** 2)) * 0.25


wl = mix_l + 0.45 * reverb(mix_l, 1)
wr = mix_r + 0.45 * reverb(mix_r, 2)
st = np.stack([wl, wr], 1)
# fades and normalisation (keep it subtle: peak around -6 dBFS)
tt = np.arange(N) / SR
st *= np.minimum(tt / 2.0, 1)[:, None] * np.minimum((DUR - tt) / 3.0, 1)[:, None]
st = np.tanh(st / np.max(np.abs(st)) * 2.0) / np.tanh(2.0) * 0.6
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'music.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('wrote', DUR, 's')
