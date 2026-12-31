#include <metal_stdlib>
using namespace metal;

// Aurore boréale (sHADEX) : deux rideaux de lumière, d'après le shader WebGL de la version web.

static float hasardAurore(float2 p) {
    p = fract(p * float2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

static float bruitAurore(float2 p) {
    float2 i = floor(p), f = fract(p);
    float2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hasardAurore(i), hasardAurore(i + float2(1, 0)), u.x),
               mix(hasardAurore(i + float2(0, 1)), hasardAurore(i + float2(1, 1)), u.x), u.y);
}

static float nappesAurore(float2 p) {
    float v = 0.0, a = 0.5;
    const float2x2 r = float2x2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
        v += a * bruitAurore(p);
        p = r * p * 2.02 + float2(3.1, 1.7);
        a *= 0.5;
    }
    return v;
}

// Renvoie la hauteur dans le rayon (pour la teinte) et l'éclat.
static float2 rideauAurore(float2 uv, float aspect, float t, float graine, float base, float ampleur, float hauteur, float2 m) {
    float x = uv.x * aspect;
    float onde = nappesAurore(float2(x * 0.55 + graine, t * 0.06 + graine));
    float bord = base + ampleur * (onde - 0.5) + 0.06 * sin(x * 1.7 + t * 0.25 + graine) + m.y * 0.05;
    float xo = x + 0.35 * nappesAurore(float2(x * 1.2, uv.y * 1.5 + t * 0.05 + graine)) + m.x * 0.25;
    float rayons = pow(nappesAurore(float2(xo * 22.0 + graine * 7.0, uv.y * 0.9 - t * 0.12)), 1.5) * 1.8;
    float d = uv.y - bord;
    float a = d > 0.0 ? exp(-d / hauteur) : exp(d / 0.018);
    a *= smoothstep(0.15, 0.65, nappesAurore(float2(xo * 0.9 + graine * 3.0, t * 0.05))) * (0.35 + rayons);
    return float2(clamp(d / (hauteur * 2.2), 0.0, 1.0), a);
}

static float3 teinteAurore(float k, half4 bas, half4 milieu, half4 pointe) {
    float3 c = mix(float3(bas.rgb), float3(milieu.rgb), smoothstep(0.0, 0.6, k));
    return mix(c, float3(pointe.rgb), smoothstep(0.45, 1.0, k));
}

[[ stitchable ]] half4 shadexAurore(float2 pos, half4 fond, float2 taille, float t, float2 souris, float lever, float intensite,
                                    half4 bas, half4 milieu, half4 pointe) {
    float2 uv = float2(pos.x / taille.x, 1.0 - pos.y / taille.y);
    float aspect = taille.x / taille.y;
    float2 m = souris - 0.5;
    float2 c1 = rideauAurore(uv, aspect, t, 0.0, 0.5, 0.3, 0.34, m);
    float2 c2 = rideauAurore(uv, aspect, t * 1.1, 5.3, 0.72, 0.2, 0.2, m * 0.6);
    float k = intensite * lever * smoothstep(0.06, 0.5, uv.x);
    float3 couleur = (teinteAurore(c1.x, bas, milieu, pointe) * c1.y + teinteAurore(c2.x, bas, milieu, pointe) * c2.y * 0.55) * k;
    float a = clamp((c1.y + c2.y * 0.55) * k, 0.0, 1.0);
    // un rien de bruit contre les bandes dans les dégradés
    couleur += (hasardAurore(pos * 2.0 + fract(t)) - 0.5) / 255.0;
    return half4(half3(couleur), half(min(a, max(couleur.r, max(couleur.g, couleur.b)))));
}
