#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

static float crayonHasard(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
static float crayonBruit(float2 p) {
    float2 i = floor(p), f = fract(p);
    f = f * f * (3 - 2 * f);
    return mix(mix(crayonHasard(i), crayonHasard(i + float2(1, 0)), f.x), mix(crayonHasard(i + float2(0, 1)), crayonHasard(i + 1), f.x), f.y);
}
static float crayonLum(SwiftUI::Layer photo, float2 p) { return dot(float3(photo.sample(p).rgb), float3(0.3, 0.59, 0.11)); }
static float crayonDoux(SwiftUI::Layer photo, float2 p, float2 d) {
    return (crayonLum(photo, p) * 2 + crayonLum(photo, p + d) + crayonLum(photo, p - d) + crayonLum(photo, p + float2(d.x, -d.y)) + crayonLum(photo, p - float2(d.x, -d.y))) / 6;
}
static float crayonHachure(float2 px, float a, float pas, float larg) {
    float c = cos(a), s = sin(a);
    float2 q = float2(px.x * c + px.y * s, -px.x * s + px.y * c);
    q.y += (crayonBruit(float2(q.x * 0.035, floor(q.y / pas))) - 0.5) * 2.4;
    float f = abs(fract(q.y / pas) - 0.5) * pas;
    float touche = smoothstep(0.16, 0.5, crayonBruit(float2(q.x * 0.028 + floor(q.y / pas) * 7.3, floor(q.y / pas))));
    return (1 - smoothstep(larg * 0.35, larg, f)) * touche;
}

/// La photo au crayon : contours (Sobel) et hachures dont la densité suit la valeur. `nuit` : 1 sur papier sombre.
[[ stitchable ]] half4 shadexCroquis(float2 position, SwiftUI::Layer photo, float4 cadre, half4 mine, float nuit) {
    float2 p = clamp(position, cadre.xy + 1, cadre.xy + cadre.zw - 1), d = float2(1.5);
    float2 px = float2(position.x - cadre.x, cadre.w - (position.y - cadre.y));
    float2 t = (float2(crayonBruit(px * 0.05), crayonBruit(px * 0.05 + 31)) - 0.5) * 3.2; // la main tremble un peu
    float2 u = clamp(p + t, cadre.xy + 4, cadre.xy + cadre.zw - 4);
    float gx = crayonDoux(photo, u + float2(d.x, 0), d) - crayonDoux(photo, u - float2(d.x, 0), d);
    float gy = crayonDoux(photo, u + float2(0, d.y), d) - crayonDoux(photo, u - float2(0, d.y), d);
    float a = smoothstep(0.035, 0.17, length(float2(gx, gy))) * 0.95;
    float v = crayonDoux(photo, clamp(p, cadre.xy + 5, cadre.xy + cadre.zw - 5), d * 3);
    v = mix(v, 1 - v, nuit); // sur papier sombre, le crayon clair dessine les lumières
    a = max(a, crayonHachure(px, 0.82, 4.6, 1.15) * smoothstep(0.70, 0.42, v) * 0.62);
    a = max(a, crayonHachure(px + 9, 0.42, 4.9, 1.15) * smoothstep(0.44, 0.22, v) * 0.66);
    a = max(a, crayonHachure(px + 3, 1.35, 5.2, 1.1) * smoothstep(0.27, 0.10, v) * 0.6);
    a *= 0.62 + 0.5 * crayonBruit(px * 1.7); // grain du papier
    return mine * half(clamp(a, 0.0, 1.0));
}
