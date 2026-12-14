"""Original score for the Batch Wise story video, composed as MIDI and rendered with real instrument samples.

Every bar lasts 2.5 s (96 bpm, 4/4), and each section lines up with a scene of story.html:
  bars  0-1   opening           warm piano and pad
  bars  2-6   library at night  pensive piano arpeggios (A minor)
  bars  7-11  classroom         pizzicato strings, glockenspiel: a little hope
  bars 12-16  corridor          sparse, ticking clock, unresolved: hesitation
  bars 17-21  canteen           lift: guitar, shaker, the main theme on piano
  bars 22-25  discovery         harp arpeggios, string swell into the app
  bars 26-35  the app works     full groove: drums, bass, piano, marimba theme
  bars 36-39  impact            strings and horns, toms: confidence
  bars 40-46  finale            the theme as an anthem, final chord rings out
Needs: pip install pretty_midi; fluidsynth with the FluidR3 GM soundfont.
Run: python3 score.py   ->  out/score.mid, out/music.wav
"""
import os
import subprocess

import numpy as np
import pretty_midi as pm
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out')
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
BPM = 96
BEAT = 60 / BPM
BAR = 4 * BEAT
END = 118.0

midi = pm.PrettyMIDI(initial_tempo=BPM)
INS = {}


def ins(name, program, drum=False):
    if name not in INS:
        INS[name] = pm.Instrument(program=program, is_drum=drum, name=name)
        midi.instruments.append(INS[name])
    return INS[name]


def note(name, program, pitch, bar, beat, dur_beats, vel, drum=False):
    start = bar * BAR + beat * BEAT
    ins(name, program, drum).notes.append(pm.Note(velocity=int(max(1, min(127, vel))), pitch=int(pitch), start=start, end=start + dur_beats * BEAT))


N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}


def p(s):  # 'C4' -> 60
    name, octave = s[:-1], int(s[-1])
    return 12 * (octave + 1) + N[name]


# Chords as root + intervals (in semitones), voiced around a middle register.
CH = {
    'C': ('C3', [0, 7, 12, 16, 19]), 'Cadd9': ('C3', [0, 7, 14, 16, 19]), 'G': ('G2', [0, 7, 12, 16, 19]),
    'Am': ('A2', [0, 7, 12, 15, 19]), 'F': ('F2', [0, 7, 12, 16, 19]), 'Fmaj7': ('F2', [0, 7, 11, 16, 19]),
    'Dm': ('D3', [0, 7, 12, 15, 19]), 'Bb': ('A#2', [0, 7, 12, 16, 19]), 'Esus': ('E2', [0, 7, 12, 17, 19]),
    'E': ('E2', [0, 7, 12, 16, 19]), 'Em': ('E2', [0, 7, 12, 15, 19]), 'Gsus': ('G2', [0, 7, 12, 17, 19]),
}


def chord_pitches(c):
    root, iv = CH[c]
    return [p(root) + i for i in iv]


PIANO, CELESTA, GLOCK, MARIMBA, HARP = 0, 8, 9, 12, 46
GUITAR, BASS, PIZZ, STRINGS, SLOWSTR = 25, 33, 45, 48, 49
HORN, BRASS, PAD, TIMP = 60, 61, 89, 47
KICK, SNARE, HAT, OHAT, CRASH, RIDE, SHAKER, WOOD, TOM_L, TOM_M, TOM_H, CLAP = 36, 38, 42, 46, 49, 51, 82, 76, 45, 47, 50, 39

# The main theme (scale degrees in C major), two bars per phrase: (pitch, beat offset in phrase, length in beats).
THEME = [('E5', 0, 1), ('G5', 1, 1), ('A5', 2, 1.5), ('G5', 3.5, .5), ('E5', 4, 1), ('D5', 5, 1), ('C5', 6, 2),
         ('E5', 8, 1), ('G5', 9, 1), ('A5', 10, 1), ('C6', 11, 1), ('B5', 12, 1.5), ('G5', 13.5, .5), ('A5', 14, 2)]
THEME_END = [('E5', 0, 1), ('G5', 1, 1), ('A5', 2, 1.5), ('G5', 3.5, .5), ('E5', 4, 1), ('D5', 5, 1), ('E5', 6, 1), ('D5', 7, 1), ('C5', 8, 8)]


def theme(name, program, bar, phrase=THEME, shift=0, vel=84, length=1.0):
    for pt, off, d in phrase:
        note(name, program, p(pt) + shift, bar, off, d * length, vel)


def pad(name, program, chords, bar0, vel=48, beats=4):
    for i, c in enumerate(chords):
        for q in chord_pitches(c)[1:]:
            note(name, program, q, bar0 + i, 0, beats, vel)


def arpeggio(name, program, chords, bar0, vel=58, step=.5, pattern=(0, 1, 2, 3, 4, 3, 2, 1), up=12):
    for i, c in enumerate(chords):
        ps = chord_pitches(c)
        for k, idx in enumerate(pattern):
            note(name, program, ps[idx] + up, bar0 + i, k * step, step * 1.6, vel - 6 * (k % 2))


def bassline(chords, bar0, vel=80, pattern=((0, 1.5), (1.5, .5), (2, 1.5), (3.5, .5))):
    for i, c in enumerate(chords):
        r = p(CH[c][0])
        r = r - 12 if r >= p('E3') else r
        for beat, d in pattern:
            note('bass', BASS, r, bar0 + i, beat, d, vel)


def drums_groove(bar0, bars, vel=1.0, fill_last=True):
    for b in range(bar0, bar0 + bars):
        for beat in (0, 2.5):
            note('drums', 0, KICK, b, beat, .25, 100 * vel, True)
        note('drums', 0, KICK, b, 2, .25, 92 * vel, True)
        for beat in (1, 3):
            note('drums', 0, SNARE, b, beat, .25, 90 * vel, True)
            note('drums', 0, CLAP, b, beat, .25, 55 * vel, True)
        for k in range(8):
            note('drums', 0, HAT, b, k * .5, .25, (70 if k % 2 == 0 else 50) * vel, True)
    if fill_last:
        b = bar0 + bars - 1
        for k, t in enumerate((3, 3.25, 3.5, 3.75)):
            note('drums', 0, [TOM_H, TOM_M, TOM_L, TOM_L][k], b, t, .25, (80 + 8 * k) * vel, True)


# ---------------------------------------------------------------- 0-1 opening
pad('pad', PAD, ['Cadd9', 'Fmaj7'], 0, vel=42)
for k, q in enumerate(chord_pitches('Cadd9')):
    note('piano', PIANO, q + 12, 0, k * .18, 7, 52 - 3 * k)
for k, q in enumerate(chord_pitches('Fmaj7')):
    note('piano', PIANO, q + 12, 1, k * .18, 4, 48 - 3 * k)

# ---------------------------------------------------------------- 2-6 library at night (pensive)
lib = ['Am', 'F', 'C', 'G', 'Am']
arpeggio('piano', PIANO, lib, 2, vel=56)
pad('strings', SLOWSTR, lib, 2, vel=40)
for i, c in enumerate(lib):
    note('bass', BASS, p(CH[c][0]) - 12 if p(CH[c][0]) >= p('E3') else p(CH[c][0]), 2 + i, 0, 4, 58)
for bar, pt in ((3, 'E5'), (4, 'G5'), (5, 'D5')):  # a question-like motif
    note('celesta', CELESTA, p(pt), bar, 2, 1.5, 46)

# ---------------------------------------------------------------- 7-11 classroom (a little hope)
cls = ['F', 'C', 'G', 'Am', 'Gsus']
pad('strings', STRINGS, cls, 7, vel=44)
for i, c in enumerate(cls):
    ps = chord_pitches(c)
    for k in range(8):
        note('pizz', PIZZ, ps[[1, 2, 3, 2][k % 4]] + 12, 7 + i, k * .5, .4, 62 - 8 * (k % 2))
    note('bass', BASS, p(CH[c][0]) - (12 if p(CH[c][0]) >= p('E3') else 0), 7 + i, 0, 2, 64)
    note('bass', BASS, p(CH[c][0]) - (12 if p(CH[c][0]) >= p('E3') else 0) + 7, 7 + i, 2, 2, 56)
for bar, pts in ((9, ['C6', 'E6', 'G6']), (10, ['A5', 'C6', 'E6'])):
    for k, pt in enumerate(pts):
        note('glock', GLOCK, p(pt), bar, 2 + k * .5, .5, 50)

# ---------------------------------------------------------------- 12-16 corridor (hesitation)
cor = ['Dm', 'Am', 'Bb', 'Esus', 'E']
pad('strings', SLOWSTR, cor, 12, vel=38)
for i, c in enumerate(cor):
    note('bass', BASS, p(CH[c][0]) - (12 if p(CH[c][0]) >= p('E3') else 0), 12 + i, 0, 4, 50)
    for k in range(4):
        note('drums', 0, WOOD, 12 + i, k, .2, 40 if k % 2 else 52, True)  # ticking clock
for bar, beat, pt in ((12, 0, 'A4'), (12, 2, 'F4'), (13, 0, 'E4'), (14, 0, 'D4'), (14, 2, 'F4'), (15, 0, 'E4'), (15, 2, 'G#4')):
    note('piano', PIANO, p(pt), bar, beat, 2, 50)
note('piano', PIANO, p('B4'), 16, 0, 4, 46)

# ---------------------------------------------------------------- 17-21 canteen (the lift)
can = ['C', 'G', 'Am', 'F', 'G']
for i, c in enumerate(can):
    ps = chord_pitches(c)
    for beat, d, v in ((0, .5, 70), (1, .5, 56), (1.5, .5, 60), (2.5, .5, 62), (3, .5, 58), (3.5, .5, 64)):  # strum
        for k, q in enumerate(ps):
            note('guitar', GUITAR, q + 12, 17 + i, beat + k * .025, d * 1.8, v - k * 2)
    for k in range(8):
        note('drums', 0, SHAKER, 17 + i, k * .5, .25, 52 if k % 2 else 38, True)
    if i >= 1:
        note('drums', 0, KICK, 17 + i, 0, .25, 74, True)
        note('drums', 0, KICK, 17 + i, 2, .25, 66, True)
bassline(can, 17, vel=70, pattern=((0, 2), (2, 1.5), (3.5, .5)))
pad('strings', STRINGS, can, 17, vel=40)
theme('piano', PIANO, 17.5, vel=78)  # starts on beat 3 of bar 17: the friend's idea

# ---------------------------------------------------------------- 22-25 discovery (rising)
dis = ['F', 'G', 'Am', 'Gsus']
for i, c in enumerate(dis):
    ps = chord_pitches(c)
    for k in range(16):
        note('harp', HARP, ps[[1, 2, 3, 4][k % 4]] + 12 + (12 if k >= 8 else 0), 22 + i, k * .25, .5, 50 + i * 6)
for i, c in enumerate(dis):
    for q in chord_pitches(c)[1:]:
        ins('strings', STRINGS).notes.append(pm.Note(velocity=40 + i * 14, pitch=q, start=(22 + i) * BAR, end=(23 + i) * BAR))
bassline(dis, 22, vel=66, pattern=((0, 4),))
for k in range(8):  # cymbal swell into the groove
    note('drums', 0, RIDE, 25, 2 + k * .25, .25, 30 + k * 10, True)
note('celesta', CELESTA, p('C6'), 24, 0, 2, 70)
note('celesta', CELESTA, p('E6'), 24, .5, 2, 66)
note('celesta', CELESTA, p('G6'), 24, 1, 3, 64)

# ---------------------------------------------------------------- 26-35 the app works (groove)
grv = ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Gsus']
note('drums', 0, CRASH, 26, 0, 1, 96, True)
drums_groove(26, 8, vel=.9, fill_last=True)
drums_groove(34, 2, vel=1.0, fill_last=True)
bassline(grv, 26, vel=84)
for i, c in enumerate(grv):  # syncopated piano chords
    ps = chord_pitches(c)
    for beat in (0, 1.5, 2.5, 3.5):
        for q in ps[1:]:
            note('piano', PIANO, q + 12, 26 + i, beat, .6, 62)
pad('strings', STRINGS, grv, 26, vel=46)
theme('marimba', MARIMBA, 26, vel=90)
theme('marimba', MARIMBA, 30, vel=94)
for pt, off, d in THEME[:7]:  # octave doubling the second time
    note('celesta', CELESTA, p(pt) + 12, 30, off, d, 50)

# ---------------------------------------------------------------- 36-39 impact (confidence)
imp = ['F', 'G', 'Am', 'C']
note('drums', 0, CRASH, 36, 0, 1, 104, True)
for i, c in enumerate(imp):
    for q in chord_pitches(c):
        note('strings', STRINGS, q, 36 + i, 0, 4, 74)
        note('brass', HORN, q + 12 if q < p('C4') else q, 36 + i, 0, 4, 62)
    for beat in (0, 1.5, 2, 3):
        note('drums', 0, TOM_L if beat in (0, 2) else TOM_M, 36 + i, beat, .25, 92, True)
    note('drums', 0, SNARE, 36 + i, 3.5, .25, 70, True)
    note('timp', TIMP, p(CH[c][0]) - (12 if p(CH[c][0]) >= p('E3') else 0), 36 + i, 0, 2, 90)
bassline(imp, 36, vel=86, pattern=((0, 1.5), (1.5, 1), (2.5, 1.5)))
for b in range(36, 40):
    for k in range(8):
        note('drums', 0, HAT, b, k * .5, .25, 56, True)
note('drums', 0, CRASH, 39, 3.5, .5, 80, True)

# ---------------------------------------------------------------- 40-46 finale (anthem)
fin = ['C', 'G', 'Am', 'F', 'F', 'G', 'C']
note('drums', 0, CRASH, 40, 0, 1, 100, True)
drums_groove(40, 6, vel=.95, fill_last=True)
bassline(fin[:6], 40, vel=84)
for i, c in enumerate(fin[:6]):
    for q in chord_pitches(c):
        note('strings', STRINGS, q + 12, 40 + i, 0, 4, 70)
    for beat in (0, 2):
        for q in chord_pitches(c)[1:]:
            note('piano', PIANO, q + 12, 40 + i, beat, 1.8, 66)
theme('brass', HORN, 40, vel=92)
theme('strings', STRINGS, 40, shift=12, vel=70)
theme('brass', HORN, 44, phrase=THEME_END[:8], vel=94)
theme('strings', STRINGS, 44, phrase=THEME_END[:8], shift=12, vel=72)
# Final chord: everyone, then ring out.
note('drums', 0, CRASH, 46, 0, 4, 110, True)
note('timp', TIMP, p('C2'), 46, 0, 4, 100)
for q in chord_pitches('Cadd9'):
    note('strings', STRINGS, q + 12, 46, 0, 6.5, 80)
    note('brass', HORN, q + 12, 46, 0, 6, 70)
    note('piano', PIANO, q + 12, 46, 0, 7, 74)
note('bass', BASS, p('C2'), 46, 0, 6, 84)
note('piano', PIANO, p('C6'), 46, 0, 7, 70)
note('celesta', CELESTA, p('G6'), 46, .5, 5, 56)

# ---------------------------------------------------------------- render
os.makedirs(OUT, exist_ok=True)
mid = os.path.join(OUT, 'score.mid')
raw = os.path.join(OUT, 'score-raw.wav')
midi.write(mid)
subprocess.run(['fluidsynth', '-ni', '-g', '0.6', '-r', '48000', '-R', '1', '-C', '1', '-F', raw, SF2, mid], check=True, capture_output=True)
sr, x = wavfile.read(raw)
x = x.astype(np.float32) / 32768.0
n = int(END * sr)
x = np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]
# Gentle fade in, fade out at the end; normalise loudness and soft-limit the peaks.
t = np.arange(n) / sr
env = np.clip(t / 0.8, 0, 1) * np.clip((END - t) / 3.0, 0, 1)
x *= env[:, None]
rms = np.sqrt(np.mean(x[int(26 * BAR * sr):int(36 * BAR * sr)] ** 2))
x *= 0.095 / max(rms, 1e-6)
x = np.tanh(x * 1.2) / np.tanh(1.2) * 0.9
wavfile.write(os.path.join(OUT, 'music.wav'), sr, (x * 32767).astype(np.int16))
os.remove(raw)
peak = 20 * np.log10(np.max(np.abs(x)) + 1e-9)
loud = 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
print(f'wrote out/music.wav  {END:.0f}s  rms {loud:.1f} dBFS  peak {peak:.1f} dBFS')
