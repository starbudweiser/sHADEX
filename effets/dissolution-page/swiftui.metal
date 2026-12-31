#include <metal_stdlib>
using namespace metal;

// Fondu en bruit doux (sHADEX) : un bruit de gradient à deux octaves, comparé à un seuil qui monte.

static float2 penteFondu(float2 i) {
    float3 p = fract(float3(i.xyx) * float3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yzx + 33.33);
    float angle = fract((p.x + p.y) * p.z) * 6.2831853;
    return float2(cos(angle), sin(angle));
}

static float bruitFondu(float2 p) {
    float2 i = floor(p), f = fract(p);
    float2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(dot(penteFondu(i), f), dot(penteFondu(i + float2(1, 0)), f - float2(1, 0)), u.x),
               mix(dot(penteFondu(i + float2(0, 1)), f - float2(0, 1)), dot(penteFondu(i + float2(1, 1)), f - float2(1, 1)), u.x), u.y);
}

// Opacité de la page sortante : pleine tant que le bruit dépasse le seuil.
[[ stitchable ]] half4 shadexFondu(float2 pos, half4 couleur, float avancement, float grain, float douceur) {
    float2 p = pos / grain + 7.3;
    float bruit = (bruitFondu(p) + 0.5 * bruitFondu(p * 2.0)) * 0.5 + 0.5;
    float seuil = 0.25 - douceur + avancement * (0.5 + douceur);
    return couleur * half(saturate((bruit - seuil) / douceur));
}
