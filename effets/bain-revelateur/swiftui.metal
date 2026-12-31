#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

// Bain révélateur (sHADEX) : les ombres montent d'abord, floues et brunes, puis les tons, les détails et la couleur.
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
// surface du bain : trois houles longues qui se croisent, jamais de clapot
static float houle(float2 p, float t) {
    return sin(dot(p, float2(0.021, 0.013)) + t * 1.9 + 1.3 * sin(p.y * 0.011 + t * 0.6))
        + 0.7 * sin(dot(p, float2(-0.014, 0.024)) - t * 1.5 + 1.1 * sin(p.x * 0.013 - t * 0.5)) + 0.45 * sin(dot(p, float2(0.034, -0.019)) + t * 2.4);
}
static float3 lire(SwiftUI::Layer image, float2 v, float2 i0, float2 it) {
    half4 c = image.sample(i0 + clamp(v, 0.003, 0.997) * it);
    return float3(c.rgb) / max(float(c.a), 0.01);
}

[[ stitchable ]] half4 shadexBain(float2 p, SwiftUI::Layer image, float2 taille, float marge, float avance, float onde, float phase, float nappes, float pixel, half4 teinte) {
    float2 i0 = float2(marge), it = taille - 2 * marge;
    float e = 420 / taille.x; // les houles gardent leur taille relative
    float2 g = float2(houle((p + float2(1.5, 0)) * e, phase) - houle((p - float2(1.5, 0)) * e, phase), houle((p + float2(0, 1.5)) * e, phase) - houle((p - float2(0, 1.5)) * e, phase));
    float2 dec = g * 13 / e * onde; // réfraction : un ou deux pixels au plus
    float3 papier = float3(teinte.rgb) * (1 + (bruit(p * 1.7) - 0.5) * 0.022 + (fbm(p * float2(0.09, 0.16)) - 0.5) * 0.05);

    // avancement local : le révélateur n'agit pas partout à la même vitesse
    float nappe = fbm((p + dec * 3) * 3.1 / taille.x + 3.7) - 0.47, centre = length((p - taille * 0.5) / taille);
    float q = saturate(avance + (nappe * 1.5 + (centre - 0.35) * 0.22) * nappes * sin(M_PI_F * saturate(avance)));
    float2 v = (p + dec - i0) / it;
    float dehors = max(max(-v.x, v.x - 1) * it.x, max(-v.y, v.y - 1) * it.y), cadre = rampe(0.6, -0.6, dehors);

    // les détails viennent après les masses : l'image part floue, et le flou se résout en grain, comme une émulsion
    float flou = 11 * pow(1 - rampe(0.12, 0.78, q), 1.4) * taille.x / 420, tour = hasard(p / pixel + 3) * 6.2832, w = 0;
    float3 net = lire(image, v, i0, it), moy = float3(0);
    for (int i = 0; i < 18; i++) {
        float f = i + 0.5, r = sqrt(f / 18), t = f * 2.39996 + tour, k = 1 - 0.5 * r;
        moy += lire(image, v + float2(cos(t), sin(t)) * r * flou / it, i0, it) * k; w += k;
    }
    moy = mix(moy / w, net, rampe(0.55, 0.85, q));
    float lum = dot(moy, float3(0.3, 0.59, 0.11));

    // noirs d'abord : chaque ton a son heure ; la prise part du dedans, pas du bord
    float prise = rampe(lum * 0.60, lum * 0.60 + 0.36, q * 1.02) * mix(rampe(0, 16 * taille.x / 420, -dehors), 1.0, rampe(0.12, 0.5, q));
    float3 c = mix(papier, mix(float3(0.105, 0.072, 0.055), papier, rampe(0, 0.92, pow(lum, 0.82))), prise);
    float couleur = rampe(0.56 + 0.16 * lum, 0.84 + 0.16 * lum, q);
    c = mix(c, moy * mix(papier / max(papier.r, 0.01), float3(1), couleur), couleur);
    c = mix(papier, c, cadre);
    c *= 1 - 0.05 * exp(-max(dehors, 0.0) / (marge * 0.16 + 0.5)) * (1 - cadre) * rampe(0.1, 0.6, avance); // dépôt au bord de l'image

    // reflet de la lampe sur le bain : large, très doux, d'en haut à gauche
    float pente = dot(g, normalize(float2(-0.6, -0.8)));
    c = c * (1 - onde * 0.05) + float3(1, 0.96, 0.88) * rampe(0.02, 0.16, pente) * onde * 0.085 - rampe(0.02, 0.18, -pente) * onde * 0.035;
    c += rampe(1.4, 0.2, min(p.x, p.y)) * 0.05 - rampe(1.6, 0.2, min(taille.x - p.x, taille.y - p.y)) * 0.08; // chant de la feuille
    c += (hasard(p / pixel) - 0.5) / 255;
    return half4(half3(saturate(c)), 1);
}
