#include <metal_stdlib>
using namespace metal;

// Relief des priorités (sHADEX) : boîtes arrondies en projection oblique, éclairées par une même lumière rasante.
// Un point à la hauteur z se dessine décalé de (0,30 z ; -0,72 z). blocs : centre, demi-taille, hauteur (5 nombres).
static float rampe(float a, float b, float x) { float t = saturate((x - a) / (b - a)); return t * t * (3 - 2 * t); }

struct SceneBlocs {
    device const float *blocs; int n; float rayon, arete, sommet;

    float distance(float3 p) const {
        float dmin = 1e4;
        for (int i = 0; i < n; i++) {
            device const float *b = blocs + i * 5;
            float h = b[4], r = min(arete, h * 0.5);
            float2 q = abs(p.xy - float2(b[0], b[1])) - float2(b[2], b[3]) + rayon;
            float2 w = float2(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rayon, abs(p.z - h * 0.5) - h * 0.5) + r;
            dmin = min(dmin, min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r);
        }
        return dmin;
    }
    float ombre(float3 p, float3 vers) const {
        float v = 1, t = 1.2;
        for (int i = 0; i < 30; i++) {
            float3 q = p + vers * t; if (q.z > sommet + 1) break;
            float d = distance(q); v = min(v, 0.5 + d / (1.6 + t * 0.24)); if (v < 0.01) break;
            t += clamp(d * 0.8, 0.9, 9.0);
        }
        v = saturate(v); return v * v * (3 - 2 * v);
    }
    float4 voir(float2 q, float3 vers, float densite, float clair, float3 matiere) const {
        // le regard descend du haut des blocs vers le sol
        float3 pas = float3(0.30, -0.72, 1), p; float norme = length(pas), z = sommet + 0.5; bool touche = false;
        for (int i = 0; i < 26; i++) {
            p = float3(q - pas.xy * z, z); float d = distance(p);
            if (d < 0.12) { touche = true; break; }
            z -= max(d / norme, 0.15); if (z <= 0) break;
        }
        if (!touche) {
            p = float3(q, 0);
            float s = ombre(p + float3(0, 0, 0.3), vers), ao = exp(-max(distance(p), 0.0) / (2.5 + sommet * 0.12)) * 0.26;
            float a = 1 - (1 - (1 - s) * densite * mix(0.62, 0.42, clair)) * (1 - ao * densite);
            return float4(float3(0.16, 0.10, 0.03) * clair * a, a);
        }
        float2 e = float2(0.35, -0.35);
        float3 n = normalize(e.xyy * distance(p + e.xyy) + e.yyx * distance(p + e.yyx) + e.yxy * distance(p + e.yxy) + e.xxx * distance(p + e.xxx));
        float l = max(dot(n, vers), 0.0), s = ombre(p + n * 0.7, vers), ciel = 0.74 + 0.26 * n.z;
        float pied = mix(0.74, 1.0, rampe(0, sommet * 0.5, p.z + n.z * sommet)), ao = saturate(0.62 + distance(p + n * 5) * 0.076);
        float3 soleil = float3(1, 0.955, 0.88), air = mix(float3(0.50, 0.495, 0.50), float3(0.66, 0.635, 0.61), clair);
        float direct = mix(1.0, s, densite * 0.86);
        float3 c = matiere * (air * ciel * pied * ao + soleil * l * direct * mix(1.0, 0.60, clair));
        c += matiere * float3(0.15, 0.115, 0.07) * (1 - n.z) * ao; // le plateau renvoie un peu de lumière chaude
        // filet brillant sur l'arête tournée vers la lumière
        float fil = pow(max(dot(n, normalize(vers + float3(-0.3, 0.72, 1) * 0.8)), 0.0), 40.0) * (1 - rampe(0.92, 0.999, n.z));
        return float4(c + soleil * fil * direct * 0.16, 1);
    }
};

[[ stitchable ]] half4 shadexRelief(float2 pos, half4 fond, float px, device const float *blocs, int nb, float rayon, float arete, float sommet,
                                    float3 vers, float densite, float clair, half4 matiere) {
    SceneBlocs scene = {blocs, nb / 5, rayon, arete, sommet};
    float4 c = float4(0);
    for (float2 o : {float2(0.125, 0.375), float2(-0.375, 0.125), float2(0.375, -0.125), float2(-0.125, -0.375)}) {
        c += 0.25 * scene.voir(pos + o * px, vers, densite, clair, float3(matiere.rgb));
    }
    c.rgb += (fract(52.9829189 * fract(dot(pos / px, float2(0.06711056, 0.00583715)))) - 0.5) / 255 * c.a;
    return half4(saturate(c));
}
