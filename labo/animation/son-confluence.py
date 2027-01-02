# Paysage sonore de « Confluence — Anastomosis » (60 s) : deux courants qui se cherchent et se rejoignent,
# le champ de bulles, des voix désaccordées qui s'accordent peu à peu (là où les vivants s'ouvrent l'un à l'autre).
import numpy as np
from scipy import signal
from scipy.io import wavfile
SR = 48000; D = 80.0; N = int(SR * D); t = np.arange(N) / SR
rng = np.random.default_rng(41)
TJ, TS, TR, TH = 30.0, 34.5, 67.0, 78.0   # jonction, début du survol, remontée, retour à l'œuvre
def ss(a, b, x): y = np.clip((x - a) / (b - a), 0, 1); return y * y * (3 - 2 * y)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def lisse(n, k): p = rng.standard_normal(n); return np.interp(np.linspace(0, n - 1, N), np.arange(n), p) * k
def pan(x, p): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def balaye(src, f_de_t, q=1.25, bloc=512):   # filtre passe-bande dont le centre suit une courbe
    out = np.zeros(N); zi = None
    for i in range(0, N, bloc):
        fc = f_de_t(i / SR); sos = signal.butter(2, [fc / q, fc * q], 'band', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        out[i:i + bloc], zi = signal.sosfilt(sos, src[i:i + bloc], zi=zi)
    return out
BUS = ('seve', 'bulles', 'voix', 'air', 'eclats', 'souffle')
bus = {k: np.zeros((N, 2)) for k in BUS}
survol = ss(TS - 2, TS + 2, t) * (1 - ss(TR, TH, t))

# 1. Deux courants : partis chacun d'un côté, ils se rapprochent et se fondent au centre
houle = 0.55 + 0.45 * np.sin(2 * np.pi * t / 7.5 + 0.6 * np.sin(2 * np.pi * t / 19))
rap = ss(4, TR, t)   # rapprochement
for c, cote in enumerate((-1, 1)):
    s = lp(rng.standard_normal(N), 650, 3) * 0.8 + bp(rng.standard_normal(N), 200, 1400) * np.clip(lisse(90, 1), 0, None)
    s *= np.roll(houle, int(cote * 1.9 * SR)) * (0.7 + 0.3 * np.abs(lisse(40, 1)))
    p = cote * 0.85 * (1 - rap)
    a_ = (p + 1) * np.pi / 4
    bus['seve'] += np.stack([s * np.cos(a_), s * np.sin(a_)], 1) * (1 - 0.35 * survol)[:, None]

# 2. Bulles lentes dans une matière visqueuse : graves, rondes, qui glissent vers le bas
def blop(t0, f0, amp, p):
    tau = rng.uniform(0.03, 0.09); n = int(SR * tau * 6); tt = np.arange(n) / SR
    f = f0 * (1 + rng.uniform(0.25, 0.6) * (1 - np.exp(-tt / (tau * 0.7))))   # la bulle monte et s'ouvre
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / tau) * (1 - np.exp(-tt / 0.004))
    s += 0.3 * lp(rng.standard_normal(n), f0 * 2) * np.exp(-tt / 0.01)
    i0 = int(t0 * SR); i1 = min(N, i0 + n)
    if i0 < N: bus['bulles'][i0:i1] += pan(s[:i1 - i0] * amp, p)
tc = 0.4
while tc < D - 1:
    taux = 2.6 * (1 - 0.3 * survol[int(tc * SR)]) * (1 - 0.7 * ss(TR, TH, tc))
    tc += rng.exponential(1 / max(taux, 0.15))
    if tc < D - 1: blop(tc, rng.uniform(160, 700), rng.uniform(0.3, 1.0), rng.uniform(-0.8, 0.8))

# 3. Voix de la terre : un bourdon de voix bouche fermée (« mm »), qui s'ouvre en « a » à la remontée
def env_f(fr, F): return sum(g / (1 + ((fr - f) / bw) ** 2) for f, bw, g in F) + 0.015
MM = [(250, 60, 1.0), (500, 120, 0.12), (2200, 300, 0.02)]
AH = [(700, 110, 1.0), (1150, 140, 0.6), (2700, 280, 0.25)]
ouv = ss(TR, TH + 1, t)
def voix(f0, n=5, ecart=0.0):
    s = np.zeros(N)
    for v in range(n):
        f = f0 * 2 ** ((rng.uniform(-10, 10) + ecart * (1 - ss(TJ, TR, t))) / 1200) * (1 + 0.004 * np.sin(2 * np.pi * rng.uniform(4.3, 5.4) * t + rng.uniform(0, 6))) * (1 + lisse(20, 0.0015))
        ph = 2 * np.pi * np.cumsum(f) / SR; k = 1
        resp = 0.65 + 0.35 * np.sin(2 * np.pi * t / rng.uniform(6, 10) + rng.uniform(0, 6))   # chaque voix respire
        while k * f0 < 3500:
            A = (1 - ouv) * env_f(k * f0, MM) + ouv * env_f(k * f0, AH)
            s += A * np.sin(k * ph + rng.uniform(0, 6)) / k ** 0.6 * resp; k += 1
    return s / n + bp(rng.standard_normal(N), 400, 2500) * 0.03
accord = {73.42: (0, 0.0), 110.0: (0, -0.6), 146.83: (0, 0.5), 220.0: (1, -0.3), 277.18: (2, 0.4), 329.63: (2, -0.5), 440.0: (3, 0.2)}
for f0, (r, p) in accord.items():
    entree = {0: ss(1, 9, t), 1: ss(10, 20, t), 2: ss(TS, TS + 6, t), 3: ss(TR, TH, t)}[r]
    bus['voix'] += pan(voix(f0, ecart=70 if p < 0 else -70) * entree * (f0 / 220) ** 0.2, p)
bus['voix'] *= (1 + 0.5 * ss(TR, TH, t) * (1 - ss(TH + 0.5, D, t) * 0.3))[:, None]

# 4. L'air du survol : un souffle large qui porte la caméra, et tourne avec elle
air = np.stack([bp(rng.standard_normal(N), 250, 3000), bp(rng.standard_normal(N), 250, 3000)], 1)
air *= np.clip(0.7 + lisse(int(D * 0.8), 0.35), 0.2, None)[:, None]
tour = np.sin(2 * np.pi * np.cumsum(0.05 + 0.08 * survol) / SR)
air[:, 0] *= 1 + 0.4 * tour; air[:, 1] *= 1 - 0.4 * tour
bus['air'] += air * survol[:, None]

# 5. Le champ de bulles : une effervescence fine, des micro-bulles qui crèvent, plus dense quand on le survole
bleu = 0.25 + 0.75 * survol * (0.5 + 0.5 * np.clip(np.sin(2 * np.pi * (t - TS) / 5.5), 0, None))
for k in range(int(D * 170)):
    tk = rng.uniform(0, D); a = bleu[int(tk * SR)]
    if rng.uniform() > a: continue
    f0 = rng.uniform(1800, 5200); tau = rng.uniform(0.002, 0.006); n = int(SR * tau * 6); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.7 * tt / tau)) / SR) * np.exp(-tt / tau) * (1 - np.exp(-tt / 0.0005))
    i0 = int(tk * SR); i1 = min(N, i0 + n); bus['eclats'][i0:i1] += pan(s[:i1 - i0] * rng.uniform(0.2, 1), rng.uniform(-0.9, 0.9))

# 6. Souffles : une inspiration à la descente, une longue expiration ronde à la remontée (wooosh)
src = rng.standard_normal(N)
insp = balaye(src, lambda x: 300 * (1800 / 300) ** ss(TJ, TS, x), 1.4) * ss(TJ - 0.5, TJ + 2.5, t) * (1 - ss(TS - 0.5, TS + 1.5, t))
src2 = rng.standard_normal(N)
exp_ = balaye(src2, lambda x: 1400 * (180 / 1400) ** ss(TR, TH + 1, x), 1.35) * ss(TR - 0.5, TR + 1.8, t) * (1 - ss(TH - 0.5, TH + 2.2, t))
exp_ = lp(exp_, 2500)
bus['souffle'] += pan(insp, 0) + np.stack([exp_, np.roll(exp_, 600)], 1)

# Mixage : une salle chaude et intime, la réverbération comme un intérieur vivant
lr = int(2.6 * SR); ti = np.arange(lr) / SR
ir = np.stack([rng.standard_normal(lr), rng.standard_normal(lr)], 1) * np.exp(-ti / 0.6)[:, None]
ir = np.stack([lp(ir[:, 0], 7000), lp(ir[:, 1], 7000)], 1); ir[:int(0.015 * SR)] *= 0; ir /= np.sqrt((ir ** 2).sum(0))
FEN = {'seve': (2, 28), 'bulles': (2, 28), 'voix': (20, 28), 'air': (38, 50), 'eclats': (38, 50), 'souffle': (68, 76)}
NIV = {'seve': -27, 'bulles': -25, 'voix': -19, 'air': -29, 'eclats': -31, 'souffle': -21}
ENVOI = {'seve': 0.15, 'bulles': 0.45, 'voix': 0.6, 'air': 0.3, 'eclats': 0.6, 'souffle': 0.4}
sec = np.zeros((N, 2)); env = np.zeros((N, 2))
for k in BUS:
    a0, a1 = (int(v * SR) for v in FEN[k]); rms = np.sqrt((bus[k][a0:a1] ** 2).mean()) + 1e-12
    x = bus[k] * 10 ** (NIV[k] / 20) / rms; sec += x; env += x * ENVOI[k]
wet = np.stack([signal.fftconvolve(env[:, c], ir[:, c])[:N] for c in range(2)], 1)
mix = sec + 0.75 * wet
mix = np.stack([hp(mix[:, 0], 30), hp(mix[:, 1], 30)], 1)
mix *= ss(0, 1.5, t)[:, None] * (1 - ss(D - 2.5, D, t))[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.05); mix *= 0.89 / np.abs(mix).max()
wavfile.write('/tmp/claude-0/s/446836463807/scratchpad/confluence-son.wav', SR, (mix * 32767).astype(np.int16)); print('ok')
