#include <metal_stdlib>
using namespace metal;

static float patineHasard(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
static float patineBruit(float2 p) {
    float2 i = floor(p), f = fract(p);
    f = f * f * (3 - 2 * f);
    return mix(mix(patineHasard(i), patineHasard(i + float2(1, 0)), f.x), mix(patineHasard(i + float2(0, 1)), patineHasard(i + 1), f.x), f.y);
}

/// Surface mate qui se polit : `usure` de 0 (neuve) à 1 (lustrée), `lumiere` de -1 à 1.
[[ stitchable ]] half4 shadexPatine(float2 position, half4 couleur, float4 cadre, float usure, float graine, float grain, float eclat, float fond, float voile, float2 lumiere) {
    float2 px = float2(position.x - cadre.x, cadre.w - (position.y - cadre.y)); // y vers le haut, en points
    float2 p = (px * 2 - cadre.zw) / cadre.w;
    float a = cadre.z / cadre.w;
    // zone usée : ovale irrégulier, un peu plus bas que le centre, là où le doigt se pose
    float2 q = (p - float2(0, -0.06)) / float2(a * 0.96, 1);
    float bord = patineBruit(p * 2.1 + graine) * 0.2 + patineBruit(p * 6 + graine) * 0.03 - 0.11;
    float rayon = mix(0.12, 1.12, usure);
    float w = (1 - smoothstep(rayon - 0.46, rayon + 0.18, length(q) + bord)) * smoothstep(0.0, 0.14, usure);
    // relief : grains sur le mat, cuvette douce sur le poli
    float2 s = px * 1.35 + graine;
    float ici = patineBruit(s);
    float2 g = float2(ici - patineBruit(s + float2(0.9, 0)), ici - patineBruit(s + float2(0, 0.9)));
    float3 N = normalize(float3(g * grain * (1 - w * 0.97) - q * w * 0.11, 1));
    float3 L = normalize(float3(-0.5, 0.72, 1.05));
    float dif = max(dot(N, L), 0.0) / L.z;
    float3 c = float3(couleur.rgb) * mix(0.9 + 0.1 * dif + (dif - 1) * 0.55, fond + (dif - 1) * 0.7, w);
    // reflet : fenêtre allongée, vue nette dans le poli, absente du mat
    float2 f = p - float2(-a * 0.30, 0.34) - lumiere * float2(0.42, 0.34) - N.xy * 0.5;
    f = float2(0.94 * f.x + 0.34 * f.y, -0.34 * f.x + 0.94 * f.y);
    float2 d = smoothstep(float2(0.62, 0.27), float2(0.10, 0.0), abs(f));
    float lueur = exp(-dot(f, f) * 1.1) * voile;
    // rayures d'usage, à peine visibles, seulement dans le reflet
    float rayures = patineBruit(float2(dot(p, float2(0.8, 0.6)) * 3, dot(p, float2(-0.6, 0.8)) * 64) + graine);
    c += float3(1, 0.965, 0.9) * w * (d.x * d.y * (0.94 + 0.12 * rayures) + lueur) * eclat * float(couleur.a);
    return half4(half3(c), couleur.a);
}
