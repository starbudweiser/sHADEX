#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

// Givre hors ligne (sHADEX) : lit une carte de croissance (rouge, l'instant où la glace arrive ; vert, son relief).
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
static float glace(texture2d<half> carte, float2 uv, float prise) {
    constexpr sampler s(filter::linear, address::clamp_to_edge);
    half4 g = carte.sample(s, uv);
    return g.g * rampe(prise + 0.004, prise - 0.035, g.r);
}

[[ stitchable ]] half4 shadexGivre(float2 p, SwiftUI::Layer contenu, float2 taille, float pixel, float prise, float fonte, float refraction, float opacite, float clair, texture2d<half> carte) {
    float2 uv = p / taille, e = pixel * 1.3 / taille;
    float cote = min(taille.x, taille.y); float2 b = min(p, taille - p); float bord = min(b.x, b.y) / cote, coin = length(max(0.34 - b / cote, 0.0));

    // fonte : part du centre, contourne les cristaux les plus épais
    float2 q = uv - 0.5; float n1 = fbm(p / cote * 7), epais = glace(carte, uv, prise);
    float age = fonte * 1.75 - length(q) * 1.38 - (n1 - 0.5) * 0.22; // > 0 : la fonte est passée ici
    float reste = fonte <= 0 ? 1 : 1 - rampe(-0.02, 0.16, age - epais * 0.13);
    float mouille = fonte <= 0 ? 0 : rampe(-0.03, 0.09, age) * (1 - rampe(0.18, 0.62, age));
    float2 pente = float2(glace(carte, uv + float2(e.x, 0), prise) - glace(carte, uv - float2(e.x, 0), prise),
                          glace(carte, uv + float2(0, e.y), prise) - glace(carte, uv - float2(0, e.y), prise)) * reste;

    // voile de givre fin entre les cristaux : il suit leur front avec un peu de retard
    float front = prise * 0.74 * (0.3 + 1.2 * n1) + coin * 0.42 * prise;
    float voile = rampe(front, front * 0.05, bord) * rampe(0, 0.1, prise);
    voile *= voile * (0.70 + 0.30 * bruit(p * 1.3) + 0.22 * (fbm(p * 0.16) - 0.5)) * reste;

    // au bord la glace est épaisse et blanche ; au front, fine comme du verre. Lumière d'en haut à gauche
    float a = saturate(voile * 0.82 + epais * reste * mix(0.30, 0.66, rampe(front * 2.1, 0, bord))) * opacite, jour = dot(pente, float2(0.62, 0.78));
    float3 blanc = mix(float3(0.82, 0.865, 0.90), float3(0.96, 0.975, 0.99), saturate(epais * 0.8 + voile * 0.35));
    blanc = saturate(blanc + jour * mix(0.55, 0.4, clair) - max(-jour, 0.0) * float3(0.20, 0.15, 0.11) * mix(0.6, 1.6, clair));

    // le contenu est réfracté par la glace, terni par le froid, puis plus dense sous le film d'eau
    float2 dec = pente * refraction * 0.9 + (float2(bruit(p * 0.09 + 3), bruit(p * 0.09 + 31)) - 0.5) * mouille * 2
        + (float2(bruit(p * 0.9), bruit(p * 0.9 + 9)) - 0.5) * voile * refraction * 0.55;
    half4 vu = contenu.sample(clamp(p + dec, 0.5, taille - 0.5));
    float3 f = float3(vu.rgb) / max(float(vu.a), 0.01);
    float froid = rampe(0, 0.25, prise) * (1 - rampe(-0.05, 0.3, fonte <= 0 ? -1 : age));
    f = mix(f, mix(float3(dot(f, float3(0.3, 0.59, 0.11))), f, 0.52) * float3(0.97, 1, 1.02) * 0.95 + 0.025, froid);
    f = mix(f, f * f * (1.25 - 0.25 * f) * 0.92 + f * 0.08, mouille * 0.7);

    // bord du film d'eau : un liseré clair très fin, du côté de la lumière
    float vif = rampe(0.045, 0, abs(age - 0.03)) * (fonte > 0 ? 1 : 0) * rampe(1.02, 0.9, fonte) * 0.16 * (0.5 + 0.5 * dot(normalize(q + 1e-4), float2(0.62, 0.78)));
    float alpha = contenu.sample(p).a;
    return half4(half3(saturate(mix(f, blanc, a) + vif) * alpha), half(alpha));
}
