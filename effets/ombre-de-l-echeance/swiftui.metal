#include <metal_stdlib>
using namespace metal;

// Ombre de l'échéance (sHADEX) : chaque jalon est debout sous son propre soleil ; l'ombre est sa projection exacte.
// jalons : x, pied, demi-largeur, hauteur, puis soleil (a, b), proximité et nuit : 8 nombres chacun.
static float rampe(float a, float b, float x) { float t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); }

[[ stitchable ]] half4 shadexCadran(float2 p, half4 fond, float px, device const float *jalons, int nb, float rayon, float ecart, float densite,
                                    float clair, float4 sol, half4 matiere) {
    float somme = 0, c = 0, nuit = 0, vis = 1, contact = 0, braise = 0;
    for (int i = 0; i < nb / 8; i++) {
        device const float *j = jalons + i * 8;
        float4 b = float4(j[0], j[1], j[2], j[3]), s = float4(j[4], j[5], j[6], j[7]);
        // le temps varie continûment le long du sol ; l'ombre longue emporte sa lumière avec elle
        float dy = p.y - b.y, dx = max(abs(p.x - b.x) - b.z, 0.0);
        float g = exp(-pow((p.x - b.x - max(dy, 0.0) * 0.35) / (ecart * 0.56), 2)); somme += g; c += g * s.z; nuit += g * s.w;
        // point de la carte qui fait de l'ombre ici : on remonte le rayon jusqu'au plan de la carte
        float z = dy / max(s.y, 0.02), x = p.x - s.x * z - b.x;
        float2 q = abs(float2(x, z - b.w * 0.5)) - float2(b.z, b.w * 0.5) + rayon;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rayon, pen = 1.2 + max(z, 0.0) * 0.13; // la pénombre s'ouvre avec la hauteur
        float o = rampe(pen, -pen, d) * rampe(-1.5, 1, dy) * (1 - s.w);
        vis *= 1 - o * mix(1.0, 0.80, saturate(z / b.w));
        contact = max(contact, exp(-length(float2(dx, dy * (dy < 0 ? 1 : 0.6))) / (b.w * 0.055)) * 0.55);
        braise += s.w * exp(-pow(length(float2(max(abs(p.x - b.x) - b.z * 0.8, 0.0) * 0.8, dy * 1.25)) / (b.w * 0.30), 1.25)) * step(-b.w, dy);
    }
    c /= max(somme, 1e-4); nuit /= max(somme, 1e-4);
    // lumière du jour restant : neutre au loin, dorée quand l'échéance approche
    float3 soleil = mix(mix(float3(0.66, 0.645, 0.61), float3(1.02, 0.70, 0.34), rampe(0.12, 0.62, c)), float3(1.04, 0.56, 0.22), rampe(0.62, 1, c)) * (1 - nuit);
    float3 air = mix(mix(float3(0.35, 0.35, 0.355), float3(0.32, 0.245, 0.225), rampe(0.15, 0.8, c)), float3(0.17, 0.155, 0.165), nuit);
    if (clair > 0.5) {
        air = mix(mix(float3(0.47, 0.465, 0.455), float3(0.46, 0.39, 0.345), rampe(0.15, 0.8, c)), float3(0.50, 0.445, 0.41), nuit);
        soleil = mix(soleil, float3(dot(soleil, float3(0.33))), 0.42) * 0.80;
    }
    float3 f = float3(matiere.rgb) * (air + soleil * mix(1.0, vis, densite)) * (1 - contact) + float3(0.62, 0.20, 0.045) * braise * mix(0.34, 0.26, clair);
    f += (fract(52.9829189 * fract(dot(p / px, float2(0.06711056, 0.00583715)))) - 0.5) / 255;
    // le sol se fond dans la page avant les bords
    float env = rampe(1, 0.30, length((p - sol.xy) / sol.zw));
    return half4(half3(saturate(f)) * half(env), half(env));
}
