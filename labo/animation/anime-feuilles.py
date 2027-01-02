# Feuilles d'automne sur l'eau : le reflet des nuages glisse et frissonne sous le vent,
# chaque feuille dérive à son rythme, tourne un peu, se berce sur les rides ; une feuille tombe et dessine des cercles.
import numpy as np, cv2, os, sys
T, FPS = 9.0, 30; N = int(T * FPS)
im = cv2.imread('im.png').astype(np.float32) / 255
fond = cv2.imread('fond3.png').astype(np.float32) / 255
m = (cv2.imread('masque3.png', 0) > 0).astype(np.uint8)
H, W = m.shape
d = np.abs(im - fond).max(-1)
alpha = np.clip(d / 0.10, 0, 1) * cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.0)
alpha = np.clip(cv2.GaussianBlur(alpha, (0, 0), 0.6) * 1.15, 0, 1)
rng = np.random.default_rng(12)
n, lab, stats, cent = cv2.connectedComponentsWithStats(m, 8)
feuilles = []
for k in range(1, n):
    x, y, w, h, a = stats[k]
    if a < 6: continue
    p = 6; x0, y0, x1, y1 = max(0, x - p), max(0, y - p), min(W, x + w + p), min(H, y + h + p)
    msk = (lab[y0:y1, x0:x1] == k).astype(np.float32)
    msk = cv2.dilate(msk, np.ones((3, 3), np.uint8))
    A = alpha[y0:y1, x0:x1] * msk
    C = im[y0:y1, x0:x1]
    cx, cy = cent[k]
    vit = rng.uniform(0.7, 1.3)
    feuilles.append(dict(x0=x0, y0=y0, C=C, A=A, cx=cx, cy=cy, vit=vit,
        om=rng.uniform(-5, 5), ph=rng.uniform(0, 6.28), err=rng.uniform(4, 9), errf=rng.uniform(0.08, 0.2)))
print('feuilles', len(feuilles))
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
clair = cv2.GaussianBlur(fond.mean(-1), (0, 0), 20)            # la ride se voit surtout dans le reflet des nuages
vis = np.clip((clair - 0.2) / 0.4, 0, 1) * 0.85 + 0.15
def bruit(e):
    f = cv2.GaussianBlur(rng.standard_normal((H // 4, W // 4)).astype(np.float32), (0, 0), e / 4)
    return cv2.resize(f / f.std(), (W, H))
rafale = bruit(160)
# courant de surface : lent, vers la droite et un peu vers le bas
cour = np.array([1.0, 0.35]); cour /= np.linalg.norm(cour); VC = 5.0   # px par seconde
# une feuille qui tombe
def seule(f):   # une feuille seule, bien pleine, de bonne taille
    h, w = f['A'].shape; a = (f['A'] > 0.5).sum(); rem = a / (h * w)
    return a * (rem > 0.45) * (400 < a < 3000) * (f['cy'] > 700)
chute = feuilles[int(np.argmax([seule(f) for f in feuilles]))]
chute['A'] = cv2.GaussianBlur(cv2.erode(np.clip((chute['A'] - 0.45) * 2.5, 0, 1), np.ones((3, 3), np.uint8)), (0, 0), 0.7)   # pas de liseré d'eau sombre autour
print('chute', chute['cx'], chute['cy'], (chute['A'] > 0.5).sum())
TX, TY, TC = 640.0, 610.0, 3.6   # point et instant d'arrivée
def rides(t):
    g = 0.55 + 0.45 * np.sin(rafale * 1.7 + t * 0.9)             # rafales qui passent
    dy = (1.6 * np.sin(yy / 7.5 - xx / 40 - t * 5.0) + 1.0 * np.sin(yy / 4.2 + xx / 63 - t * 7.3 + 1) + 0.7 * np.sin(yy / 12 + xx / 25 - t * 3.1)) * g
    dx = 0.5 * np.sin(xx / 30 + yy / 17 - t * 4.2) * g
    return dx * vis, dy * vis
anneau = 0
def cercles(t):
    global anneau
    if t < TC: anneau = 0; return 0, 0
    r = np.sqrt((xx - TX) ** 2 + ((yy - TY) * 1.35) ** 2) + 1e-3   # vue en perspective : cercles aplatis
    age = t - TC; front = 60 * age
    env = np.exp(-((r - front) / (14 + 10 * age)) ** 2) * np.exp(-age / 2.2) * np.clip(front / 20, 0, 1)
    a = 3.2 * env * np.sin((r - front) / 5.0)
    anneau = a
    return a * (xx - TX) / r, a * (yy - TY) * 1.35 / r
os.makedirs('images', exist_ok=True)
PL = [int(a) for a in sys.argv[1:]] or list(range(N))
for i in PL:
    t = i / FPS
    dx, dy = rides(t); cx_, cy_ = cercles(t); dx = dx + cx_; dy = dy + cy_
    glisse = 14.0 * t / T        # le reflet des nuages glisse lentement
    bg = cv2.remap(fond, (xx - glisse - dx).astype(np.float32), (yy - glisse * 0.2 - dy).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    bg *= (1 + 0.05 * dy[..., None] / 3 * vis[..., None])   # la lumière joue sur les rides
    bg = bg * (1 + 0.06 * anneau)[..., None] if np.ndim(anneau) else bg
    out = bg.copy()
    for f in feuilles:
        if f is chute: continue
        ux = VC * f['vit'] * t * cour[0] + f['err'] * np.sin(f['errf'] * t + f['ph']) - f['err'] * np.sin(f['ph'])
        uy = VC * f['vit'] * t * cour[1] + 0.6 * f['err'] * np.sin(0.7 * f['errf'] * t + f['ph'] * 1.3) - 0.6 * f['err'] * np.sin(f['ph'] * 1.3)
        icx, icy = int(np.clip(f['cx'] + ux, 0, W - 1)), int(np.clip(f['cy'] + uy, 0, H - 1))
        uy += dy[icy, icx] * 0.6; ux += dx[icy, icx] * 0.6            # bercée par les rides
        ang = f['om'] * t / T
        lx, ly = f['cx'] - f['x0'], f['cy'] - f['y0']
        M = cv2.getRotationMatrix2D((lx, ly), ang, 1.0); M[0, 2] += f['x0'] + ux; M[1, 2] += f['y0'] + uy
        h, w = f['A'].shape
        X0 = int(max(0, f['x0'] + ux - 12)); Y0 = int(max(0, f['y0'] + uy - 12)); X1 = int(min(W, f['x0'] + ux + w + 12)); Y1 = int(min(H, f['y0'] + uy + h + 12))
        if X1 <= X0 or Y1 <= Y0: continue
        M2 = M.copy(); M2[0, 2] -= X0; M2[1, 2] -= Y0
        A = cv2.warpAffine(f['A'], M2, (X1 - X0, Y1 - Y0))[..., None]
        C = cv2.warpAffine(f['C'], M2, (X1 - X0, Y1 - Y0))
        out[Y0:Y1, X0:X1] = out[Y0:Y1, X0:X1] * (1 - A) + C * A
    # la feuille qui tombe : elle descend en se balançant, grossie (plus près de l'œil), puis se pose et dérive
    f = chute; h, w = f['A'].shape; lx, ly = f['cx'] - f['x0'], f['cy'] - f['y0']
    if t < TC:
        p = t / TC; s = 1.0 + 0.7 * (1 - p) ** 1.5; ang = 35 * np.sin(p * 7) * (1 - p)
        px = TX + 90 * np.sin(p * 5.5) * (1 - p) - 160 * (1 - p); py = TY - 420 * (1 - p) ** 1.3
        vis_a = np.clip(p * 4, 0, 1)
    else:
        a = t - TC; s = 1.0; ang = 8 * np.exp(-a * 1.5) * np.sin(a * 6); px = TX + VC * a * cour[0]; py = TY + VC * a * cour[1]; vis_a = 1
    M = cv2.getRotationMatrix2D((lx, ly), ang, s); M[0, 2] += px - lx; M[1, 2] += py - ly
    A = cv2.warpAffine(f['A'], M, (W, H))[..., None] * vis_a
    C = cv2.warpAffine(f['C'], M, (W, H))
    if t < TC:   # son ombre sur l'eau, qui la rejoint
        Ms = cv2.getRotationMatrix2D((lx, ly), ang, 1.0); Ms[0, 2] += TX - lx + (px - TX) * 0.3; Ms[1, 2] += TY - ly + (py - TY) * 0.15
        S = cv2.GaussianBlur(cv2.warpAffine(f['A'], Ms, (W, H)), (0, 0), 6 * (1 - t / TC) + 1)[..., None] * 0.35 * vis_a
        out *= 1 - S
    out = out * (1 - A) + C * A
    cv2.imwrite(f'images/f{i:04d}.jpg', np.clip(out * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 94])
    if i % 30 == 0: print(i, flush=True)
print('ok')
