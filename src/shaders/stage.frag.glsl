uniform sampler2D uTextureA;
uniform sampler2D uTextureB;
uniform vec4 uRect;
uniform float uRadius;
uniform float uMix;
uniform float uVel;
uniform float uTransition;
uniform float uGrade;
uniform float uZoom;
uniform vec2 uMouse;
varying vec2 vUv;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  vec2 uv = vUv - 0.5;
  uv.y *= 1.0 + uVel * 0.018;
  uv -= uMouse * 0.002;
  uv += 0.5;

  vec2 p = vUv;
  vec4 rect = uRect;
  vec2 b = rect.zw * 0.5;
  vec2 c = rect.xy + b;
  vec2 local = p - c;
  float sd = roundedBox(local, b, uRadius);
  float inside = 1.0 - smoothstep(-0.004, 0.004, sd);

  vec2 videoUV = clamp((uv - (c - b)) / (b * 2.0), 0.0, 1.0);
  vec2 zoomCenter = vec2(0.48, 0.5);
  videoUV = zoomCenter + (videoUV - zoomCenter) / max(uZoom, 1.0);
  vec4 a = texture2D(uTextureA, videoUV);
  vec4 btex = texture2D(uTextureB, videoUV);
  vec3 color = mix(a.rgb, btex.rgb, uMix);
  color += vec2(uVel * 0.006, -uVel * 0.006).xxy;
  color = mix(color, color * vec3(0.82, 0.86, 1.02), uGrade);

  float border = 1.0 - smoothstep(0.0, 0.006, abs(sd));
  color = mix(color, vec3(1.0), border * 0.5);
  float vignette = smoothstep(0.9, 0.25, length(vUv - 0.5));
  color *= mix(0.82, 1.0, vignette);
  float noise = fract(sin(dot(vUv + uTransition, vec2(12.9898,78.233))) * 43758.5453);
  color = mix(color, vec3(0.66, 0.08, 0.20), uTransition * step(noise, uTransition) * 0.18);
  gl_FragColor = vec4(color, inside);
}
