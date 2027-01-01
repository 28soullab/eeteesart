# « Confluence — Anastomosis » : les couches de l'œuvre vivent chacune à leur manière, et la lumière passe de l'une à l'autre.
# Boucle parfaite de 20 s, 1080 × 1440.
import numpy as np, cv2, os, sys
T, FPS, W, H = 20.0, 30, 1080, 1440
im = cv2.imread('/root/.claude/uploads/ed5a2107-71e8-56f2-ba1b-793e7012e4e0/ed9667a7-image.jpg')
im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
img = im.astype(np.float32) / 255
rng = np.random.default_rng(5)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
L = img @ np.array([0.11, 0.59, 0.3], np.float32)
# --- les couches, par couleur (affectation douce aux teintes de l'œuvre)
lab = cv2.cvtColor(cv2.GaussianBlur(im, (0, 0), 2), cv2.COLOR_BGR2LAB).astype(np.float32)
cent = {'sombre': (48, 45, 38), 'vert': (49, 70, 65), 'brun': (73, 97, 127), 'orange': (102, 130, 174), 'lavande': (194, 174, 189)}
cl = {k: cv2.cvtColor(np.uint8([[v]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32) for k, v in cent.items()}
d = {k: ((lab - c) ** 2).sum(-1) for k, c in cl.items()}
dm = np.min(np.stack(list(d.values())), 0)
w = {k: np.exp(-(v - dm) / 120.0) for k, v in d.items()}
s = sum(w.values()); w = {k: cv2.GaussianBlur(v / s, (0, 0), 3) for k, v in w.items()}
# le noir moucheté (les bulles) se distingue du noir lisse (l'huile sombre) par son grain
hp = L - cv2.GaussianBlur(L, (0, 0), 3)
grain = cv2.GaussianBlur(np.abs(hp), (0, 0), 14)
mouche = np.clip((grain - 0.012) / 0.012, 0, 1) * w['sombre']
liquide = np.clip(w['vert'] + w['sombre'] - mouche, 0, 1)
chaud = np.clip(w['brun'] + w['orange'], 0, 1); lum = w['lavande']
# --- les bulles : extraites, l'œuvre est réparée dessous, elles vivront à part
bm = ((hp > 0.045) & (cv2.GaussianBlur(w['sombre'], (0, 0), 4) > 0.35)).astype(np.uint8)
bm = cv2.dilate(bm, np.ones((3, 3), np.uint8))
base = cv2.inpaint(im, bm * 255, 3, cv2.INPAINT_TELEA).astype(np.float32) / 255
bulles = np.clip(img - base, 0, 1) * bm[..., None]
print('bulles', int(bm.sum()))
def champ(e):
    f = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), e); return f / (f.std() + 1e-9)
def per(t, lst, amp):   # déplacement périodique (boucle)
    th = 2 * np.pi * t / T
    dx = sum(a * np.cos(k * th) + b * np.sin(k * th) for a, b, k in lst)
    dy = sum(b * np.cos(k * th + 1.1) - a * np.sin(k * th + 0.6) for a, b, k in lst)
    return dx * amp, dy * amp
# --- le fil du liquide : le long des coulées vertes, dans le sens dominant (vers le bas, en diagonale)
gm = cv2.GaussianBlur(liquide, (0, 0), 6)
gx = cv2.Sobel(gm, cv2.CV_32F, 1, 0); gy = cv2.Sobel(gm, cv2.CV_32F, 0, 1)
Jxx, Jyy, Jxy = (cv2.GaussianBlur(a, (0, 0), 20) for a in (gx * gx, gy * gy, gx * gy))
ang = 0.5 * np.arctan2(2 * Jxy, Jxx - Jyy) + np.pi / 2
fx, fy = np.cos(ang), np.sin(ang)
sg = np.sign(fx * -0.55 + fy * 0.83); sg[sg == 0] = 1
fx, fy = cv2.GaussianBlur(fx * sg, (0, 0), 16), cv2.GaussianBlur(fy * sg, (0, 0), 16)
n = np.sqrt(fx ** 2 + fy ** 2) + 1e-6; fx /= n; fy /= n
vit = (0.35 + 0.65 * liquide) * (1 - 0.6 * lum)
# --- les rives orange respirent vers l'extérieur : elles s'ouvrent vers leurs voisines
rm = cv2.GaussianBlur(chaud + lum, (0, 0), 10)
nx = cv2.Sobel(rm, cv2.CV_32F, 1, 0, ksize=5); ny = cv2.Sobel(rm, cv2.CV_32F, 0, 1, ksize=5)
nn = np.sqrt(nx ** 2 + ny ** 2) + 1e-4; nx, ny = -nx / nn, -ny / nn   # vers le dehors
bande = np.clip(nn / np.percentile(nn, 95), 0, 1)
# un champ de parcours pour les ondes de lumière qui passent d'une forme à l'autre
parcours = (xx * -0.35 + yy * 0.94) / 520 + champ(120) * 0.35
ondes = [(champ(8), champ(8), 2), (champ(4), champ(4), 3)]
houle = [(champ(30), champ(30), 1), (champ(18), champ(18), 2)]
dbul = [(champ(40), champ(40), 1), (champ(25), champ(25), 2)]
scint = [(champ(2.0), champ(2.0), k) for k in (5, 7, 9)]
os.makedirs('images', exist_ok=True)
N = int(T * FPS); PL = [int(a) for a in sys.argv[1:]] or list(range(N))
for i in PL:
    t = i / FPS; th = 2 * np.pi * t / T
    # 1. les rives qui respirent, avec un décalage qui voyage d'une forme à l'autre
    resp = np.sin(th * 2 - parcours * 2 * np.pi)
    ax = nx * bande * 7.5 * resp; ay = ny * bande * 7.5 * resp
    # 2. la houle lente de l'ensemble, et le frémissement fin des cœurs lavande
    hx, hy = per(t, houle, 2.0); ox, oy = per(t, ondes, 1.4)
    DX = hx + ax * (chaud + lum) + ox * lum; DY = hy + ay * (chaud + lum) + oy * lum
    # 3. le liquide qui coule le long de son fil (deux couches qui se relaient : 5 cycles par boucle)
    ph = (t / (T / 5)) % 1; p2 = (ph + 0.5) % 1; wc = abs(1 - 2 * ph)
    Lf = 56.0 * vit * liquide
    def couche(p):
        return cv2.remap(base, (xx - DX - fx * (p - 0.5) * Lf).astype(np.float32), (yy - DY - fy * (p - 0.5) * Lf).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    col = couche(ph) * wc + couche(p2) * (1 - wc)
    # 4. l'anastomose : une onde de lumière parcourt le réseau, s'allume dans une forme puis passe à la suivante
    onde = np.clip(np.sin(2 * np.pi * (parcours - t / T * 2)), 0, 1) ** 3
    ec_c = chaud * 0.28 * onde; ec_l = lum * 0.3 * onde
    col = col * (1 + ec_c[..., None] * np.array([0.45, 0.8, 1.0], np.float32) + ec_l[..., None] * np.array([1.0, 0.75, 0.95], np.float32))
    # 5. les bulles vivent à part : elles dérivent dans le noir, scintillent, s'éteignent et renaissent
    bx, by = per(t, dbul, 6.0)
    B = cv2.remap(bulles, (xx - DX * 0.3 - bx).astype(np.float32), (yy - DY * 0.3 - by).astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
    sx, _ = per(t, scint, 1.0)
    tw = np.clip(0.9 + 0.6 * sx / 1.7, 0.05, 2.0) ** 1.5
    col = 1 - (1 - col) * (1 - np.clip(B * tw[..., None] * 1.2, 0, 1))
    cv2.imwrite(f'images/f{i:04d}.jpg', np.clip(col * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 94])
    if i % 60 == 0: print(i, flush=True)
print('ok')
