"""Turn a music track into a smooth looping background file.
Usage: python3 tools/make_music_loop.py INPUT OUTPUT.mp3 [--start 2.6] [--end 66.2] [--xfade 1.5] [--lufs -16]
How it loops: the part between --start and --end is kept, and its last --xfade seconds are
cross-faded into its beginning, so the end of the file flows straight into its start
(no silence, no click). Loudness is normalised so the music stays gentle.
Needs ffmpeg and numpy."""
import argparse, subprocess, numpy as np, tempfile, os

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--start', type=float, default=2.6); ap.add_argument('--end', type=float, default=66.2)
ap.add_argument('--xfade', type=float, default=1.5); ap.add_argument('--lufs', type=float, default=-16)
ap.add_argument('--rate', type=int, default=44100)
a = ap.parse_args()

sr = a.rate
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.src, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'],
                     capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
s, e, n = int(a.start * sr), int(a.end * sr), int(a.xfade * sr)
body = x[s:e - n].copy()
tail = x[e - n:e]
t = np.linspace(0, np.pi / 2, n)
body[:n] = body[:n] * np.sin(t) + tail * np.cos(t)   # equal-power crossfade: tail -> start
with tempfile.TemporaryDirectory() as d:
    w = os.path.join(d, 'loop.f32')
    body.astype(np.float32).tofile(w)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', w,
                    '-af', f'loudnorm=I={a.lufs}:TP=-2:LRA=11', '-ar', str(sr),
                    '-c:a', 'libmp3lame', '-b:a', '48k', '-ac', '1', a.out], check=True)
print(f'{a.out}: {len(body) / sr:.2f}s loop, crossfade {a.xfade}s')
