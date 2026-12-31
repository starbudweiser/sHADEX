#include <metal_stdlib>
using namespace metal;

// Lumière du voisin (sHADEX) : la lampe a la taille d'une tuile ; elle éclaire le sol, coupé par les autres tuiles,
// et les arêtes tournées vers elle. Longueurs en points. boites : centre et demi-taille de chaque tuile.
static float sdBoite(float2 p, float4 b, float r) {
    float2 q = abs(p - b.xy) - b.zw + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
static float rampe(float a, float b, float x) { float t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); }

[[ stitchable ]] half4 shadexVoisin(float2 p, half4 fond, float2 taille, float2 marge, float px, device const float *boites, int nb,
                                    device const float *parts, int np, float4 lampe, float rayon, float arete,
                                    float portee, float force, float ombre, float clair, half4 teinte) {
    float dedans = 1e4, e = 0; float4 b = float4(0);
    for (int i = 0; i < np; i++) {
        float4 t = float4(boites[i * 4], boites[i * 4 + 1], boites[i * 4 + 2], boites[i * 4 + 3]);
        float d = sdBoite(p, t, rayon);
        if (d < dedans) { dedans = d; b = t; e = parts[i]; }
    }
    float2 v = lampe.xy + clamp(p - lampe.xy, -lampe.zw * 0.8, lampe.zw * 0.8) - p;
    float dist = max(length(v), 0.001); float2 dir = v / dist;
    float chute = 1 / (1 + pow(dist / (portee * 0.42), 2.0)) * rampe(portee * 1.25, portee * 0.3, dist);
    float tuile = rampe(px * 0.7, -px * 0.7, dedans);

    // le sol : lumière rasante, coupée par les tuiles éteintes qui se trouvent sur le trajet
    float vis = 1, t = 1.5, haut = dist * 0.62;
    for (int k = 0; k < 26 && t <= haut; k++) {
        float2 q = p + dir * t; float d = 1e4;
        for (int i = 0; i < np; i++) {
            d = min(d, sdBoite(q, float4(boites[i * 4], boites[i * 4 + 1], boites[i * 4 + 2], boites[i * 4 + 3]), rayon) + parts[i] * 1e3);
        }
        vis = min(vis, mix(saturate(0.5 + d * 5 / (t + 4)), 1.0, rampe(haut * 0.55, haut, t)));
        t += clamp(d * 0.7, 1.2, 9.0);
    }
    vis = vis * vis * (3 - 2 * vis);
    float sol = chute * vis * force * mix(0.6 + 0.4 * rampe(0, arete * 3, dedans), 1.0, e), manque = chute * (1 - vis);
    float2 m = saturate(min(p, taille - p) / marge); m = m * m * (3 - 2 * m); // éteinte avant le bord du calque
    sol *= m.x * m.y; manque *= m.x * m.y;

    // la tuile : arête éclairée du bon côté, puis lumière qui frise la face
    float2 g = float2(sdBoite(p + float2(0.6, 0), b, rayon) - sdBoite(p - float2(0.6, 0), b, rayon),
                      sdBoite(p + float2(0, 0.6), b, rayon) - sdBoite(p - float2(0, 0.6), b, rayon));
    float face = max(dot(normalize(g + 1e-5), dir), 0.0), fil = rampe(arete, arete * 0.4, -dedans);
    float4 bord = float4(p.x - b.x + b.z, b.x + b.z - p.x, p.y - b.y + b.w, b.y + b.w - p.y), vers = float4(-dir.x, dir.x, -dir.y, dir.y);
    float voile = dot(exp(-bord / (b.w * 0.42)), max(vers, 0.0));
    float cote = (1 - e) * rampe(b.w * 0.1, b.w * 0.55, dist);
    float haute = (fil * 1.3 * pow(face, 0.8) + voile * 0.2 + 0.03) * chute * force * cote;
    float dos = dot(exp(-bord / (b.w * 0.3)), max(-vers, 0.0)) * chute * cote;

    float lum = mix(sol * mix(0.62, 0.66, clair), haute, tuile), noir = mix(manque * 0.75, dos * 0.42, tuile) * ombre;
    // tramage : pas de paliers visibles dans les dégradés sombres
    float tr = (fract(52.9829189 * fract(dot(p / px, float2(0.06711056, 0.00583715)))) - 0.5) * 2.2 / 255;
    lum = saturate(lum + tr * rampe(0, 0.02, lum));
    noir = saturate(noir - tr * rampe(0, 0.02, noir));
    // le coeur est plus clair que la lueur : la teinte se sature en s'éloignant
    float3 c = float3(teinte.rgb), vif = mix(float3(1, 0.95, 0.84), c, clair * 0.8);
    float3 doux = mix(float3(1, 0.8, 0.5), c, clair * 0.9), loin = mix(float3(1, 0.6, 0.27), c, clair * 0.6);
    float3 l = mix(mix(loin, doux, rampe(0, 0.5, lum)), vif, rampe(0.5, 0.95, lum));
    return half4(half3(l * lum + float3(0.24, 0.16, 0.07) * clair * noir * (1 - lum)), half(lum + noir * (1 - lum)));
}
