#include <metal_stdlib>
using namespace metal;

// Tombée du jour (sHADEX) : sol et cartes éclairés par un soleil qui descend. s : 0 plein jour, 1 nuit.
static float2 bornes(float2 p, float4 b, float r) { return abs(p - b.xy) - b.zw + r; }
static float boite(float2 p, float4 b, float r) { float2 q = bornes(p, b, r); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
static float rampe(float a, float b, float x) { float t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); }
static float4 carte(device const float *c, int i) { return float4(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3]); }

[[ stitchable ]] half4 shadexSoir(float2 p, half4 fond, float2 taille, float px, device const float *cartes, int nb, float rayon, float hauteur,
                                  float jour, float densite, float aube, half4 solJour, half4 carteJour, half4 solNuit, half4 carteNuit, half4 couchant) {
    int n = nb / 4;
    // l'ombre de la nuit vient de la droite, à l'opposé du soleil
    float s = saturate(jour + (p.x / taille.x - 0.5) * 0.26 * sin(M_PI_F * saturate(jour)));
    float el = mix(56.0, 3.2, rampe(0, 0.62, s)) * M_PI_F / 180, bas = rampe(0.02, 0.5, s);
    float2 vers = -normalize(mix(float2(0.5, 1), float2(1, 0.22), bas)); // vers le soleil, à plat
    float feu = 1 - rampe(0.60, 0.84, s);
    float3 dore = mix(mix(float3(couchant.rgb), float3(1, 0.86, 0.68), 0.5), mix(float3(1, 0.60, 0.38), float3(1, 0.64, 0.56), aube), rampe(0.42, 0.82, s));
    float3 soleil = mix(float3(1, 0.985, 0.955), dore, rampe(0.08, 0.46, s));
    float3 ciel = mix(float3(0.47, 0.475, 0.48), mix(float3(0.50, 0.43, 0.405), float3(0.49, 0.42, 0.435), aube), rampe(0.05, 0.5, s));

    float d = 1e4; float4 b = float4(0);
    for (int i = 0; i < n; i++) { float e = boite(p, carte(cartes, i), rayon); if (e < d) { d = e; b = carte(cartes, i); } }
    float surCarte = rampe(px * 0.6, -px * 0.6, d);

    // ombre portée : longueur = hauteur / tan(élévation), pénombre qui s'ouvre avec la distance
    float loin = min(hauteur / tan(el), taille.x * 0.62), vis = 1, t = 0.8;
    for (int k = 0; k < 52 && t <= loin; k++) {
        float e = 1e4;
        for (int i = 0; i < n; i++) { e = min(e, boite(p + vers * t, carte(cartes, i), rayon)); }
        vis = min(vis, mix(saturate(0.5 + e / (1.4 + 0.15 * t)), 1.0, rampe(loin * 0.72, loin, t)));
        t += clamp(e * 0.7, 1 + t * 0.035, 9.0);
    }
    vis = mix(vis * vis * (3 - 2 * vis), 1.0, surCarte);
    float contact = mix(1 - 0.22 * exp(-max(d, 0.0) / (hauteur * 0.45)), 1.0, surCarte);

    // nappe de lumière rasante : plus vive du côté du soleil, quand il est bas
    float rase = rampe(0.12, 0.5, s) * feu, nappe = 1 + rase * (0.16 * exp(-p.x / (taille.x * 0.36)) - 0.16 * p.x / taille.x);
    float3 c = float3(mix(solJour.rgb, carteJour.rgb, half(surCarte))) * (ciel + soleil * mix(0.55, 0.56, bas) * feu * nappe * mix(1.0, vis, densite)) * contact;

    // arêtes : le bord tourné vers le soleil s'allume, d'autant plus qu'il est bas
    float2 g = float2(boite(p + float2(0.6, 0), b, rayon) - boite(p - float2(0.6, 0), b, rayon), boite(p + float2(0, 0.6), b, rayon) - boite(p - float2(0, 0.6), b, rayon));
    float2 nn = normalize(g + 1e-5); float bord = rampe(max(1.3, hauteur * 0.18), 0, -d) * surCarte;
    c += bord * max(dot(nn, vers), 0.0) * soleil * feu * mix(0.10, 0.62, rase);
    c *= 1 - bord * max(-dot(nn, vers), 0.0) * mix(0.05, 0.22, rase) * feu;

    // la nuit : ses propres couleurs, un filet de lumière neutre sur le haut des cartes
    float3 nuit = mix(float3(solNuit.rgb) * (1 - 0.34 * exp(-max(d, 0.0) / (hauteur * 0.9))), float3(carteNuit.rgb), surCarte) + bord * max(-nn.y, 0.0) * 0.075;
    c = mix(c, nuit, rampe(0.56, 0.97, s));
    c += (fract(52.9829189 * fract(dot(p / px, float2(0.06711056, 0.00583715)))) - 0.5) / 255;
    return half4(half3(saturate(c)), 1);
}
