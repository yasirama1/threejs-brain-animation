uniform vec3 viewVector;
uniform float c;
uniform float p;
uniform vec3 glowColor;
uniform float uTime;
uniform float uFadeTime;
uniform vec2 uMouse;
uniform bool isCustomAlpha;
uniform float uAlpha;
uniform vec2 uResolution;

attribute vec2 aDelayDuration;
attribute float size;

varying float intensity;
varying vec2 vUv;

void main() {
    vUv = uv;
    intensity = pow(c - dot(normalize(viewVector), normal), p);
    
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * (300.0 / -mvPosition.z);
    
    gl_Position = projectionMatrix * mvPosition;
} 