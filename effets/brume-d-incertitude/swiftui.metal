#include <metal_stdlib>
using namespace metal;

static float brumeHasard(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
static float brumeNappe(float2 p) {
    float2 i = floor(p), f = fract(p);
    f = f * f * (3 - 2 * f);
    return mix(mix(brumeHasard(i), brumeHasard(i + float2(1, 0)), f.x), mix(brumeHasard(i + float2(0, 1)), brumeHasard(i + 1), f.x), f.y);
}

/// Brume dont la densité est la probabilité. `serie` : hauteur médiane et écart type, en points, de x0 au bord droit.
/// `visee` : (abscisse, force, largeur de la condensation) ; `reglages` : (densité, grain, trait, jours par point).
[[ stitchable ]] half4 shadexBrume(float2 position, half4 couleur, float4 cadre, float x0, float3 visee, float4 reglages, float gain, device const float *serie, int nombre) {
    float2 p = position - cadre.xy;
    float l = cadre.z, trait = reglages.z, k = (p.x - x0) * reglages.w;
    if (k < 0 || nombre < 4) return half4(0);
    float u = (p.x - x0) / max(1.0, l - x0) * (nombre / 2 - 1);
    int i = clamp(int(u), 0, nombre / 2 - 2);
    float m = mix(serie[i * 2], serie[i * 2 + 2], u - i), s = max(trait * 0.42, mix(serie[i * 2 + 1], serie[i * 2 + 3], u - i));
    float z = abs(p.y - m) / s;
    if (z > 3.1) return half4(0);
    // diluée en s'étalant, et fondue avant le bord : jamais de coupure nette
    float bord = sqrt(smoothstep(0.0, 1.0, (l - p.x) / (l * 0.2)));
    float pic = min(1.0, pow(trait * 1.15 / s, 0.42)) * bord;
    float e = (p.x - visee.x) / visee.z, pres = exp(-e * e) * visee.y;
    float loin = 1 - 0.45 * visee.y * (1 - pres) * smoothstep(0.0, 1.0, (visee.x - x0) / (l * 0.05));
    float a = pic * exp(-z * z * 0.5) * loin;
    if (pres > 0.01) a = mix(a, clamp((1.28 - z) * s * 1.1 + 0.5, 0.0, 1.0) * (0.62 + 0.3 * pic) * sqrt(bord), min(1.0, pres * 1.05));
    // grains fins, plus de lentes nappes qui rendent la brume vivante
    float2 q = floor(p * 1.6);
    float seuil = 0.04 + 0.92 * (0.72 * brumeHasard(q + 3.7) + 0.28 * (0.6 * brumeNappe(q / 32) + 0.4 * brumeNappe(q / 13.5 + 9)));
    float grains = clamp((a * 1.25 - seuil) / 0.22 + 0.5, 0.0, 1.0);
    // près d'aujourd'hui la brume est encore le trait lui-même : pleine, sans grain
    float g = reglages.y * clamp(k / 1.6, 0.0, 1.0);
    float o = mix(a, grains * (0.35 + 0.65 * a) + a * 0.18, g) * mix(1.0, reglages.x, clamp(k, 0.0, 1.0)) * bord * gain;
    return couleur * half(clamp(o, 0.0, 1.0));
}
