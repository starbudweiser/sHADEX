#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

static float bueeHasard(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
static float bueeBruit(float2 p) {
    float2 i = floor(p), f = fract(p);
    f = f * f * (3 - 2 * f);
    return mix(mix(bueeHasard(i), bueeHasard(i + float2(1, 0)), f.x), mix(bueeHasard(i + float2(0, 1)), bueeHasard(i + 1), f.x), f.y);
}
/// gouttes : une par case au plus ; renvoie (pente x, pente y, présence)
static float3 bueeGouttes(float2 px, float cote, float part) {
    float2 c = floor(px / cote), f = fract(px / cote), o = float2(bueeHasard(c), bueeHasard(c + 17.3));
    if (bueeHasard(c + 3.7) >= part) return float3(0);
    float R = 0.10 + 0.20 * bueeHasard(c + 9.1);
    float2 d = (f - 0.36 - 0.28 * o) / float2(R, R * 1.12);
    float m = 1 - smoothstep(0.78, 1.0, length(d));
    return float3(d * m, m);
}

/// Vitre embuée posée sur le contenu, qu'elle ne rend qu'à travers un flou d'écart type `flou` ; `masque` : ce qui est essuyé. `a` et `b` : deux filets (x, y, rayon, opacité).
[[ stitchable ]] half4 shadexBuee(float2 position, SwiftUI::Layer contenu, float4 cadre, float flou, float buee, float clair, float4 a, float4 b, texture2d<half> masque) {
    constexpr sampler s2(filter::linear, address::clamp_to_edge);
    float2 px = position - cadre.xy, uv = px / cadre.zw;
    float bruit = bueeBruit(px * 0.09) * 0.6 + bueeBruit(px * 0.33) * 0.3 + bueeBruit(px * 0.9) * 0.1;
    float m = masque.sample(s2, uv).r;
    // bord irrégulier : la buée tient par petites nappes
    float s = m + (bruit - 0.5) * 0.42 * smoothstep(0.02, 0.3, m);
    float net = smoothstep(0.40, 0.56, s);
    float mouille = smoothstep(0.16, 0.42, s) * (1 - smoothstep(0.46, 0.72, s));
    // pente du bord essuyé, pour l'éclairer d'un côté
    float2 e = 2.2 / cadre.zw;
    float2 g = float2(masque.sample(s2, uv + float2(e.x, 0)).r - masque.sample(s2, uv - float2(e.x, 0)).r, masque.sample(s2, uv + float2(0, e.y)).r - masque.sample(s2, uv - float2(0, e.y)).r);
    // buée : contenu très flou, voile laiteux inégal, piqué de microgouttes
    half4 somme = half4(0);
    for (int i = 0; i < 128; i++) {
        float r = flou * sqrt(-2 * log(1 - (i + 0.5) / 134)), t = i * 2.39996323;
        somme += contenu.sample(clamp(position + r * float2(cos(t), sin(t)), cadre.xy + 1, cadre.xy + cadre.zw - 1));
    }
    float3 fond = float3(somme.rgb / max(somme.a, 0.01h)), lait = mix(float3(0.375, 0.37, 0.36), float3(0.885, 0.862, 0.803), clair);
    float nappe = 0.86 + 0.26 * (bueeBruit(px * 0.012 + 4) * 0.7 + bueeBruit(px * 0.035) * 0.3) + 0.10 * (1 - uv.y);
    float3 c = mix(fond, lait, clamp(buee * nappe, 0.0, 1.0));
    c += (bueeHasard(floor(px * 1.8)) - 0.5) * 0.016;
    float2 L = float2(-0.62, -0.78); // lumière en haut à gauche
    c += dot(bueeGouttes(px, 4.6, 0.6).xy, L) * mix(0.017, 0.022, clair);
    // quelques vraies gouttes, claires comme de petites loupes
    for (int i = 0; i < 2; i++) {
        float3 q = i == 0 ? bueeGouttes(px + 31, 13, 0.2) : bueeGouttes(px + 77, 31, 0.2 * (1 - net));
        float l = length(q.xy), pente = dot(q.xy, L);
        float3 eau = mix(fond, lait, 0.55) * mix(0.86, 0.93, clair) + 0.13 * smoothstep(0.35, 0.95, -pente) * mix(1.0, 0.55, clair) - 0.05 * smoothstep(0.3, 0.95, pente);
        eau += 0.42 * (1 - smoothstep(0.12, 0.26, length(q.xy - float2(-0.36, -0.42)))) * step(0.5, q.z);
        c = mix(c, eau, q.z * (i == 0 ? 0.45 : 1.0) * step(0.0, l));
    }
    // bord mouillé : l'eau repoussée s'y accumule, reflet vers la lumière, ombre à l'opposé
    c += mouille * (dot(g, float2(0.62, 0.78)) * mix(0.34, 0.26, clair) + mix(0.035, -0.05, clair));
    float al = 1 - net, film = net * 0.035;
    // la vitre essuyée garde un film très mince et quelques perles
    float3 perles = bueeGouttes(px + 140, 15, 0.12) * net * (1 - smoothstep(0.75, 1.0, s));
    float3 k = c * al + film * (1 - clair);
    al = max(al, film * clair * 0.5);
    k += max(0.0, dot(perles.xy, L)) * 0.35 * perles.z;
    al += perles.z * 0.16 * (1 - al);
    // deux filets : une goutte lourde en tête, bombée, qui éclaire en bas à droite comme une loupe
    for (int i = 0; i < 2; i++) {
        float4 G = i == 0 ? a : b;
        if (G.w < 0.01) continue;
        float2 d = (px - G.xy) / float2(G.z, G.z * 1.28);
        d.y += 0.10 * d.x * d.x;
        float relief = dot(d, L);
        float3 eau = mix(fond, lait, 0.30) * (1 - 0.28 * clair) + 0.30 * smoothstep(0.45, 0.9, -relief) * (1 - clair * 0.4) - 0.16 * smoothstep(0.2, 0.9, relief) + 0.75 * (1 - smoothstep(0.10, 0.24, length(d - float2(-0.34, -0.40))));
        float f = (1 - smoothstep(0.86, 1.0, length(d))) * G.w;
        k = mix(k, eau, f);
        al = mix(al, 1.0, f);
    }
    al = clamp(al, 0.0, 1.0);
    return half4(half3(clamp(k, 0.0, 1.0)), half(al));
}
