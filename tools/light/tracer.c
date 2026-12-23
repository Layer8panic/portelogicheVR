/* Path tracer minimo per la luce fissa: BVH, luci sferiche con ombre morbide, cielo notturno, rimbalzi diffusi.
   gcc -O3 -march=native -ffast-math -pthread tracer.c -lm -o tracer
   uso: tracer scena.bin punti.bin uscita.bin campioniDiretti campioniIndiretti */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <pthread.h>
#include <stdint.h>
typedef struct { float x, y, z; } V; typedef struct { V a, e1, e2, n, alb; } T; typedef struct { float lo[3]; int l; float hi[3]; int n; } N;
typedef struct { V p, I; float r; } L;
static V v(float x, float y, float z) { V r = { x, y, z }; return r; } static V add(V a, V b) { return v(a.x+b.x, a.y+b.y, a.z+b.z); } static V sub(V a, V b) { return v(a.x-b.x, a.y-b.y, a.z-b.z); } static V mul(V a, float s) { return v(a.x*s, a.y*s, a.z*s); } static V had(V a, V b) { return v(a.x*b.x, a.y*b.y, a.z*b.z); }
static float dot(V a, V b) { return a.x*b.x + a.y*b.y + a.z*b.z; } static V cross(V a, V b) { return v(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x); } static V norm(V a) { float l = sqrtf(dot(a, a)); return mul(a, l > 0 ? 1/l : 0); }
static T *tr; static int nt; static N *nd; static int nn; static L *li; static int nl; static V sky, hor; static float *pts, *out; static int np, SD, SI;
static float *cen; static int *ord;
static void bounds(int s, int n, float *lo, float *hi) { for (int k = 0; k < 3; k++) { lo[k] = 1e30; hi[k] = -1e30; } for (int i = s; i < s+n; i++) { T *t = &tr[ord[i]]; V q[3] = { t->a, add(t->a, t->e1), add(t->a, t->e2) }; for (int j = 0; j < 3; j++) { float *f = &q[j].x; for (int k = 0; k < 3; k++) { if (f[k] < lo[k]) lo[k] = f[k]; if (f[k] > hi[k]) hi[k] = f[k]; } } } }
static void split(int id, int s, int n) {
  N *d = &nd[id]; bounds(s, n, d->lo, d->hi); if (n <= 4) { d->l = s; d->n = n; return; }
  float clo[3] = {1e30,1e30,1e30}, chi[3] = {-1e30,-1e30,-1e30}; for (int i = s; i < s+n; i++) for (int k = 0; k < 3; k++) { float c = cen[ord[i]*3+k]; if (c < clo[k]) clo[k] = c; if (c > chi[k]) chi[k] = c; }
  float best = 1e30; int ba = -1, bb = 0; enum { B = 16 };
  for (int a = 0; a < 3; a++) { float w = chi[a]-clo[a]; if (w < 1e-7f) continue; int c[B] = {0}; float lo[B][3], hi[B][3]; for (int b = 0; b < B; b++) for (int k = 0; k < 3; k++) { lo[b][k] = 1e30; hi[b][k] = -1e30; }
    for (int i = s; i < s+n; i++) { int t = ord[i], b = (cen[t*3+a]-clo[a])/w*B; if (b >= B) b = B-1; c[b]++; V q[3] = { tr[t].a, add(tr[t].a, tr[t].e1), add(tr[t].a, tr[t].e2) }; for (int j = 0; j < 3; j++) { float *f = &q[j].x; for (int k = 0; k < 3; k++) { if (f[k] < lo[b][k]) lo[b][k] = f[k]; if (f[k] > hi[b][k]) hi[b][k] = f[k]; } } }
    float ra[B]; int rc[B]; float l[3] = {1e30,1e30,1e30}, h[3] = {-1e30,-1e30,-1e30}; int cc = 0; for (int b = B-1; b > 0; b--) { cc += c[b]; for (int k = 0; k < 3; k++) { if (lo[b][k] < l[k]) l[k] = lo[b][k]; if (hi[b][k] > h[k]) h[k] = hi[b][k]; } float x = h[0]-l[0], y = h[1]-l[1], z = h[2]-l[2]; ra[b] = cc ? x*y+y*z+z*x : 0; rc[b] = cc; }
    for (int k = 0; k < 3; k++) { l[k] = 1e30; h[k] = -1e30; } cc = 0; for (int b = 0; b < B-1; b++) { cc += c[b]; for (int k = 0; k < 3; k++) { if (lo[b][k] < l[k]) l[k] = lo[b][k]; if (hi[b][k] > h[k]) h[k] = hi[b][k]; } if (!cc || !rc[b+1]) continue; float x = h[0]-l[0], y = h[1]-l[1], z = h[2]-l[2], q = (x*y+y*z+z*x)*cc + ra[b+1]*rc[b+1]; if (q < best) { best = q; ba = a; bb = b; } } }
  int m = s; if (ba < 0) m = s + n/2; else { float w = chi[ba]-clo[ba]; for (int i = s; i < s+n; i++) { int b = (cen[ord[i]*3+ba]-clo[ba])/w*B; if (b >= B) b = B-1; if (b <= bb) { int t = ord[i]; ord[i] = ord[m]; ord[m++] = t; } } if (m == s || m == s+n) m = s+n/2; }
  int c = nn; nn += 2; d->l = c; d->n = 0; split(c, s, m-s); split(c+1, m, s+n-m);
}
static int hit(V o, V d, float tm, int any, float *th, int *back) {
  float inv[3] = { 1/(d.x == 0 ? 1e-12f : d.x), 1/(d.y == 0 ? 1e-12f : d.y), 1/(d.z == 0 ? 1e-12f : d.z) }, *O = &o.x; int st[64], sp = 0, id = 0, r = -1;
  for (;;) { N *q = &nd[id]; float t0 = 0, t1 = tm; for (int k = 0; k < 3; k++) { float a = (q->lo[k]-O[k])*inv[k], b = (q->hi[k]-O[k])*inv[k]; if (a > b) { float t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; }
    if (t0 <= t1) { if (q->n) { for (int i = q->l; i < q->l+q->n; i++) { T *t = &tr[i]; V p = cross(d, t->e2); float det = dot(t->e1, p); if (fabsf(det) < 1e-12f) continue; float f = 1/det; V s = sub(o, t->a); float u = f*dot(s, p); if (u < 0 || u > 1) continue; V w = cross(s, t->e1); float vv = f*dot(d, w); if (vv < 0 || u+vv > 1) continue; float h = f*dot(t->e2, w); if (h > 1e-4f && h < tm) { if (any) return 1; tm = h; r = i; *back = dot(t->n, d) > 0; } } }
      else { int a = q->l, b = a+1; N *A = &nd[a], *B2 = &nd[b]; float ca = 0, cb = 0; for (int k = 0; k < 3; k++) { ca += (A->lo[k]+A->hi[k])*(&d.x)[k]; cb += (B2->lo[k]+B2->hi[k])*(&d.x)[k]; } if (ca > cb) { int t = a; a = b; b = t; } st[sp++] = b; id = a; continue; } }
    if (!sp) break; id = st[--sp]; }
  *th = tm; return any ? 0 : r;
}
static uint32_t rn(uint32_t *s) { uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; } static float rf(uint32_t *s) { return (rn(s) >> 8) * (1.f/16777216.f); }
static V sph(uint32_t *s) { float z = rf(s)*2-1, a = rf(s)*6.2831853f, r = sqrtf(1-z*z); return v(r*cosf(a), r*sinf(a), z); }
static V direct(V p, V n, uint32_t *s, int all) { /* irradianza dalle luci */
  V E = v(0,0,0); float cdf[64], sum = 0; if (!all) { for (int i = 0; i < nl; i++) { V d = sub(li[i].p, p); float q = (li[i].I.x+li[i].I.y+li[i].I.z)/(dot(d, d)+.05f)*(dot(d, n) > -li[i].r ? 1 : 0); sum += q; cdf[i] = sum; } if (sum <= 0) return E; }
  for (int i0 = 0; i0 < (all ? nl : 1); i0++) { int i = i0; float w = 1; if (!all) { float u = rf(s)*sum; i = 0; while (i < nl-1 && cdf[i] < u) i++; float q = cdf[i]-(i ? cdf[i-1] : 0); if (q <= 0) continue; w = sum/q; }
    V q = add(li[i].p, mul(sph(s), li[i].r*cbrtf(rf(s)))), d = sub(q, p); float d2 = dot(d, d), l = sqrtf(d2); d = mul(d, 1/l); float c = dot(d, n); if (c <= 0) continue; float t; int b; if (hit(p, d, l-.02f, 1, &t, &b)) continue; E = add(E, mul(li[i].I, c/(d2 < .02f ? .02f : d2)*w)); }
  return E;
}
static V skyc(V d) { float h = d.y; if (h < 0) return mul(hor, .3f); h = sqrtf(h); return add(mul(sky, h), mul(hor, 1-h)); }
static V cosd(V n, uint32_t *s, float u, float w) { u += rf(s); if (u > 1) u -= 1; float a = 6.2831853f*w, r = sqrtf(u), z = sqrtf(1-u); V t = fabsf(n.x) > .5f ? v(0,1,0) : v(1,0,0); V b = norm(cross(n, t)); t = cross(b, n); return norm(add(add(mul(t, r*cosf(a)), mul(b, r*sinf(a))), mul(n, z))); }
static volatile int nxt = 0;
static void *work(void *q) {
  for (;;) { int s0 = __sync_fetch_and_add(&nxt, 256); if (s0 >= np) return 0; int e = s0+256 < np ? s0+256 : np;
    for (int i = s0; i < e; i++) { uint32_t s = (i*2654435761u) ^ 0x9e3779b9u; if (!s) s = 1; rn(&s); rn(&s); V n = v(pts[i*6+3], pts[i*6+4], pts[i*6+5]), p = add(v(pts[i*6], pts[i*6+1], pts[i*6+2]), mul(n, .006f)); V E = v(0,0,0), G = v(0,0,0); int bk = 0;
      for (int k = 0; k < SD; k++) E = add(E, direct(p, n, &s, 1)); if (SD) E = mul(E, 1.f/SD);
      for (int k = 0; k < SI; k++) { V o = p, nn2 = n, th = v(1,1,1), Lx = v(0,0,0); for (int b = 0; b < 5; b++) { V d = b ? cosd(nn2, &s, 0, rf(&s)) : cosd(n, &s, (k+.5f)/SI*0, rf(&s)); float t; int back = 0; int h = hit(o, d, 1e9f, 0, &t, &back); if (h < 0) { Lx = add(Lx, had(th, skyc(d))); break; } if (!b && back && t < .35f) bk++; T *q2 = &tr[h]; V m = back ? mul(q2->n, -1) : q2->n; o = add(add(o, mul(d, t)), mul(m, .002f)); nn2 = m; th = had(th, q2->alb); Lx = add(Lx, mul(had(th, direct(o, m, &s, 0)), 1/3.14159265f)); if (b > 1) { float pr = fmaxf(th.x, fmaxf(th.y, th.z))*1.4f; if (pr > 1) pr = 1; if (rf(&s) > pr) break; th = mul(th, 1/pr); } } G = add(G, Lx); }
      if (SI) G = mul(G, 3.14159265f/SI); out[i*4] = E.x+G.x; out[i*4+1] = E.y+G.y; out[i*4+2] = E.z+G.z; out[i*4+3] = SI ? (float)bk/SI : 0; } }
}
int main(int c, char **a) {
  FILE *f = fopen(a[1], "rb"); int h[2]; fread(h, 4, 2, f); nt = h[0]; nl = h[1]; float sk[6]; fread(sk, 4, 6, f); sky = v(sk[0], sk[1], sk[2]); hor = v(sk[3], sk[4], sk[5]); li = malloc(nl*sizeof(L)+1); fread(li, sizeof(L), nl, f); float *b = malloc(nt*48L); fread(b, 48, nt, f); fclose(f);
  tr = malloc(nt*sizeof(T)); cen = malloc(nt*12L); ord = malloc(nt*4L); nd = malloc(nt*2L*sizeof(N)); for (int i = 0; i < nt; i++) { float *q = b+i*12L; T *t = &tr[i]; t->a = v(q[0],q[1],q[2]); t->e1 = sub(v(q[3],q[4],q[5]), t->a); t->e2 = sub(v(q[6],q[7],q[8]), t->a); t->n = norm(cross(t->e1, t->e2)); t->alb = v(q[9],q[10],q[11]); for (int k = 0; k < 3; k++) cen[i*3+k] = (q[k]+q[3+k]+q[6+k])/3; ord[i] = i; } nn = 1; split(0, 0, nt);
  T *t2 = malloc(nt*sizeof(T)); for (int i = 0; i < nt; i++) t2[i] = tr[ord[i]]; tr = t2;
  SD = atoi(a[4]); SI = atoi(a[5]); f = fopen(a[2], "rb"); fread(&np, 4, 1, f); pts = malloc(np*24L); fread(pts, 24, np, f); fclose(f); out = malloc(np*16L); pthread_t th[8]; int nth = c > 6 ? atoi(a[6]) : 2; for (int i = 0; i < nth; i++) pthread_create(&th[i], 0, work, 0); for (int i = 0; i < nth; i++) pthread_join(th[i], 0);
  f = fopen(a[3], "wb"); fwrite(out, 16, np, f); fclose(f); fprintf(stderr, "%d triangoli, %d punti fatti\n", nt, np); return 0; }
