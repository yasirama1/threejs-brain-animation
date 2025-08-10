uniform vec3 glowColor;
uniform float uFlashingAlpha;
uniform bool uIsFlashing;
uniform bool isWinnerActive;
uniform float uWinnerSelected;

varying float intensity;
varying float alpha;
varying vec4 vBubbles;
varying vec4 vMemory;

void main() {
    // Create circular particle shape
    float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
    float pct = 1.0 - smoothstep(0.0, 0.5, distanceToCenter);
    
    vec3 glow = glowColor * intensity;
    
    // Special color for winner bubbles
    if (vBubbles.w == 3.0) {
        glow = mix(glow, vec3(0.0, 0.9, 0.0), 0.5);
    }
    
    gl_FragColor = vec4(glow, pct * clamp(alpha, 0.0, 1.0));
    
    // Apply flashing effect
    if (uIsFlashing) {
        gl_FragColor = vec4(glow, pct * gl_FragColor.a * uFlashingAlpha);
    }
    
    // Highlight winner memory region
    if (vMemory.w == uWinnerSelected && isWinnerActive) {
        gl_FragColor += vec4(glow, pct * gl_FragColor.a);
    }
} 