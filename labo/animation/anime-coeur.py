# Le cœur de lave : la forme orange respire, bat comme un cœur de géant, sa matière en fusion coule et ses bords bouillonnent.
# Boucle parfaite de 10 s, fond transparent.
import numpy as np, cv2, os, sys
T, FPS = 10.0, 30
src = cv2.imread('/root/.claude/uploads/ed5a2107-71e8-56f2-ba1b-793e7012e4e0/9791c7b5-image.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
x0, y0, x1, y1 = 457 - 90, 319 - 90, 2157 + 90, 1568 + 90
src = src[y0:y1, x0:x1]
K = 0.62
src = cv2.resize(src, None, fx=K, fy=K, interpolation=cv2.INTER_AREA)
H, W = src.shape[:2]
A = src[..., 3]; C = src[..., :3]
# couleur prolongée au-delà du bord (pour que le flot n'aspire pas de noir)
pm = C * A[..., None]; fill = np.zeros_like(C)
for r in (61, 25, 9, 3):
    bc = cv2.GaussianBlur(pm, (0, 0), r); ba = cv2.GaussianBlur(A, (0, 0), r)
    fill = np.where((ba > 1e-3)[..., None], bc / np.maximum(ba, 1e-4)[..., None], fill)
ext = C * A[..., None] + fill * (1 - A[..., None])
rng = np.random.default_rng(11)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
ys, xs = np.where(A > 0.5); cy, cx = ys.mean(), xs.mean()
def champ(echelle, n=1):
    f = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), echelle)
    return f / (f.std() + 1e-9)
# flot de convection : rotationnel d'un bruit lent (la lave tourne sur elle-même)
psi = champ(55) + 0.5 * champ(22)
vy, vx = np.gradient(psi); vx, vy = vy, -vx
nv = np.sqrt(vx ** 2 + vy ** 2); vx /= nv.max(); vy /= nv.max()
# ondes de surface (périodiques) et bouillonnement du bord
har = [(champ(9), champ(9), 1), (champ(5), champ(5), 2), (champ(3), champ(3), 3)]
har2 = [(champ(14), champ(14), 1), (champ(7), champ(7), 2)]
bord = cv2.GaussianBlur((np.abs(cv2.Laplacian(cv2.GaussianBlur(A, (0, 0), 2), cv2.CV_32F)) > 0.002).astype(np.float32), (0, 0), 6)
bord /= bord.max()
# battements : un grand cœur lent, un peu irrégulier (le pas du géant qui a bu), lub-dub
battements = np.array([0.0, 1.18, 2.22, 3.38, 4.46, 5.58, 6.74, 7.80, 8.90])
def coeur(t):
    b = 0.0
    for tb in battements:
        for dt, amp in ((0, 1.0), (0.3, 0.55)):
            x = (t - tb - dt) % T
            b += amp * (x / 0.07) * np.exp(1 - x / 0.07) if x < 1.2 else 0
    return b
def ondule(t, liste, amp):
    th = 2 * np.pi * t / T
    dx = sum(a * np.cos(k * th) + b * np.sin(k * th) for a, b, k in liste)
    dy = sum(b * np.cos(k * th + 1.3) - a * np.sin(k * th + 0.7) for a, b, k in liste)
    return dx * amp, dy * amp
Ldep = 34.0   # chemin parcouru par la lave en un cycle de flot (px)
os.makedirs('coeur', exist_ok=True)
n = int(sys.argv[1]) if len(sys.argv) > 1 else int(T * FPS)
for i in range(n):
    t = i / FPS; th = 2 * np.pi * t / T
    b = coeur(t)
    # pose : le cœur se gonfle à chaque battement ; un lent roulis, comme un pas incertain
    s = 1 + 0.03 * b
    rot = np.deg2rad(0.8 * np.sin(th) + 0.35 * np.sin(2 * th + 1))
    tx, ty = 3.0 * np.sin(th + 0.4), 2.0 * np.sin(2 * th)
    X0, Y0 = xx - cx - tx, yy - cy - ty
    Xs = (np.cos(rot) * X0 + np.sin(rot) * Y0) / s + cx
    Ys = (-np.sin(rot) * X0 + np.cos(rot) * Y0) / s + cy
    # forme : les bords frémissent et bouillonnent
    ex, ey = ondule(t, har2, 1.4)
    ex2, ey2 = ondule(t * 1.0, har, 1.0)
    Xa = Xs + (ex + ex2 * (0.6 + 2.2 * bord)); Ya = Ys + (ey + ey2 * (0.6 + 2.2 * bord))
    alpha = cv2.remap(A, Xa.astype(np.float32), Ya.astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
    # matière : deux couches qui coulent le long du flot et se relaient (boucle : 2 cycles par 10 s)
    ph = (t / (T / 2)) % 1.0; p2 = (ph + 0.5) % 1.0; w = abs(1 - 2 * ph)
    rx, ry = ondule(t, har2, 1.6)
    def couche(p):
        return cv2.remap(ext, (Xs + rx - vx * (p - 0.5) * Ldep).astype(np.float32), (Ys + ry - vy * (p - 0.5) * Ldep).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    col = couche(ph) * w + couche(p2) * (1 - w)
    # lumière : reliefs de la lave, une lumière qui tourne lentement, des reflets qui glissent
    lum = cv2.GaussianBlur(col @ np.array([0.11, 0.59, 0.3], np.float32), (0, 0), 4.0)
    gy, gx = np.gradient(lum)
    nz = 1.0 / np.sqrt(1 + (gx * 14) ** 2 + (gy * 14) ** 2)
    nx_, ny_ = -gx * 14 * nz, -gy * 14 * nz
    la = th + 0.6
    L = np.array([0.55 * np.cos(la), 0.55 * np.sin(la), 0.83])
    hx, hy, hz = L[0], L[1], L[2] + 1; hn = np.sqrt(hx * hx + hy * hy + hz * hz)
    spec = np.clip((nx_ * hx + ny_ * hy + nz * hz) / hn, 0, 1) ** 90
    diff = np.clip(nx_ * L[0] + ny_ * L[1] + nz * L[2], 0, 1)
    col = np.clip(col, 0, 1) ** 1.12 * (0.92 + 0.14 * diff)[..., None]
    # il brûle plus fort à chaque battement : le rouge monte vers l'or
    chaud = 0.22 * b
    col = col * (1 + chaud) + chaud * 0.5 * np.clip(col - 0.35, 0, 1) * np.array([0.3, 0.9, 1.0], np.float32)
    col += spec[..., None] * np.array([0.45, 0.85, 1.0], np.float32) * (0.45 + 0.4 * b)
    # halo : la lumière déborde légèrement de la forme, plus au battement
    brille = np.clip(col * alpha[..., None] - 0.55, 0, None)
    halo = cv2.GaussianBlur(brille, (0, 0), 18) * (0.6 + 0.9 * b)
    rgb = col * alpha[..., None] + halo * (1 - 0.8 * alpha[..., None])
    a_out = np.clip(np.maximum(alpha, halo.max(-1) * 1.2), 0, 1)
    rgb_s = np.clip(rgb / np.maximum(a_out, 1e-4)[..., None], 0, 1)
    out = np.dstack([rgb_s, a_out])   # BGR + A
    cv2.imwrite(f'coeur/f{i:04d}.png', (out * 255 + 0.5).astype(np.uint8))
    if i % 50 == 0: print(i, flush=True)
print('ok', W, H)
