#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

// Enveloppe à contre-jour (sHADEX) : la lumière est absorbée couche par couche (Beer-Lambert, le bleu d'abord).
static float hasard(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
static float bruit(float2 p) {
    float2 i = floor(p), f = fract(p); f = f * f * (3 - 2 * f);
    return mix(mix(hasard(i), hasard(i + float2(1, 0)), f.x), mix(hasard(i + float2(0, 1)), hasard(i + 1), f.x), f.y);
}
static float fbm(float2 p) {
    float s = 0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * bruit(p); p = float2x2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 7.1; a *= 0.5; }
    return s;
}
static float rampe(float a, float b, float x) { float t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); }
// fibres : lignes de niveau d'un bruit étiré, fines et rares
static float fibre(float2 p, float a, float g) {
    p = float2x2(cos(a), sin(a), -sin(a), cos(a)) * p; p += 0.035 * float2(bruit(p * 7 + g), bruit(p * 7 - g));
    return rampe(0.07, 0, abs(bruit(float2(p.x * 11, p.y * 88) + g) - 0.5)) * rampe(0.6, 0.85, bruit(p * float2(9, 40) + g * 3));
}

// Un document vu par transparence : rouge, l'épaisseur de la feuille ; vert ou bleu, ce que l'encre et l'image arrêtent.
[[ stitchable ]] half4 shadexDensite(float2 pos, half4 c, float profond) {
    float encre = pow(saturate(1 - dot(float3(c.rgb), float3(0.3, 0.59, 0.11)) / max(float(c.a), 0.001)), 1.3) * c.a;
    return half4(half(0.451 * c.a), half(encre * (1 - profond)), half(encre * 0.69 * profond), c.a);
}

// Le calque reçu est la carte des densités ; p et L sont en hauteurs d'enveloppe.
[[ stitchable ]] half4 shadexEnveloppe(float2 pos, SwiftUI::Layer carte, float2 taille, float pixel, float3 lampe, float halo, float flou, float finesse, float clair, half4 teinte) {
    float H = taille.y, A = taille.x / H, px = pixel / H, feuL = lampe.z;
    float2 p = pos / H, L = float2(lampe.x * A, lampe.y);

    // rabats : celui du haut recouvre celui du bas, qui recouvre les côtés
    float ax = sqrt(pow(p.x - A * 0.5, 2) + 0.0016) - 0.04, pente = 2 / A;
    float dHaut = (0.60 * (1 - ax * pente) + 0.012 - p.y) / sqrt(1 + pow(pente * 0.60, 2));
    float dBas = (p.y - (1 - 0.56 * (1 - ax * pente))) / sqrt(1 + pow(pente * 0.56, 2));
    float haut = rampe(-px, px, dHaut), bas = rampe(-px, px, dBas);
    float nappe = fbm(p * 5) - 0.5, grain = bruit(p * 190) - 0.5, fib = fibre(p, 0.5, 1.7) + fibre(p, -0.8, 9.2) + fibre(p, 1.9, 4.4);

    // couches de papier traversées, puis documents : flous, et décalés par la lampe comme une ombre projetée
    float couche = 1.55 + 0.75 * haut + 0.6 * bas + 0.5 * rampe(0.05 + px, 0.05 - px, dBas) * bas + nappe * 0.42 + grain * 0.1 + fib * 0.16;
    float3 d = float3(0); float total = 0;
    for (int i = 0; i < 16; i++) {
        float f = i + 0.5, r = sqrt(f / 16), t = f * 2.39996, w = 1 - 0.55 * r;
        float2 o = float2(cos(t), sin(t)) * r * flou / H;
        float3 s1 = float3(carte.sample((L + (p + o - L) * 0.985) * H).rgb), s2 = float3(carte.sample((L + (p + o * 1.7 - L) * 0.955) * H).rgb);
        d += float3(s1.r, s1.g, s2.b) * w; total += w;
    }
    couche += dot(d / total, float3(1.5, 2.3, 3.4));

    // la lampe : cœur, puis diffusion large dans l'épaisseur du papier
    float dist = length(p - L);
    float feu = feuL * (1.35 / (1 + pow(dist / (halo * 0.42), 2)) + 0.35 * exp(-dist * dist / (halo * halo * 0.06))) * rampe(halo * 1.35, halo * 0.35, dist);
    float3 lumiere = float3(1, 0.79, 0.52) * feu * exp(-couche * float3(0.30, 0.47, 0.82) * mix(1.5, 0.75, finesse)) * mix(3.1, 2.7, clair);

    // la pièce, éclairée d'en haut à gauche ; ombre du rabat et chants du papier
    float piece = 0.93 + 0.13 * dot(float2(0.5 * A, 0.5) - p, float2(0.35, 0.75)) + nappe * 0.07 + grain * 0.035 - fib * 0.025;
    float dh = min(dHaut, 0.0), gauche = p.x < A * 0.5 ? 1 : 0;
    float ombre = (exp(dh * 34) * 0.30 + exp(dh * 150) * 0.22) * (1 - haut);
    float chants = rampe(2.2 * px, 0, abs(dHaut - 1.4 * px)) * 0.10 + rampe(2 * px, 0, abs(dBas - 1.2 * px)) * mix(0.05, 0.13, gauche) * (1 - haut);
    float creux = exp(min(dBas, 0.0) * 90) * (1 - bas) * (1 - haut) * mix(0.15, 0.05, gauche);
    piece = piece * (1 - ombre) * (1 - creux) + chants;
    piece += rampe(3 * px, 0, min(p.x, p.y)) * 0.10 - rampe(4 * px, 0, min(A - p.x, 1 - p.y)) * 0.12;

    float3 papier = float3(teinte.rgb);
    float3 c = papier * piece * mix(0.4, 0.98, clair) * (1 - mix(0.18, 0.3, clair) * feuL) + lumiere * mix(float3(1), papier, 0.35);
    c = mix(c, 0.72 + 0.28 * (1 - exp((0.72 - c) / 0.28)), step(0.72, c)); // le cœur sature en douceur
    c.b = mix(c.b, 0.76, rampe(0.8, 0.99, c.g) * 0.75); c.g -= 0.04 * rampe(0.8, 1, c.g); // vers un blanc chaud
    c += (hasard(pos / pixel) - 0.5) / 255;
    return half4(half3(saturate(c)), 1);
}
