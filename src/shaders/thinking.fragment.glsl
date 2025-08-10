uniform vec3 glowColor;
uniform float c;
uniform float p;
uniform float uTime;
uniform float uFadeTime;
uniform bool isCustomAlpha;
uniform float uAlpha;

varying float intensity;

void main() {
    // Create circular particle shape
    float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
    float pct = 1.0 - smoothstep(0.0, 0.5, distanceToCenter);
    
    vec3 glow = glowColor * intensity;
    
    // Add pulsing effect
    float pulse = sin(uTime * 2.0) * 0.5 + 0.5;
    glow += vec3(pulse * 0.3);
    
    float finalAlpha = isCustomAlpha ? uAlpha : (pct * intensity * uFadeTime);
    
    gl_FragColor = vec4(glow, finalAlpha);
} 