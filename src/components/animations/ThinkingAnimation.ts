import {
  Scene,
  Camera,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Color,
  Vector2,
  Vector3,
  AdditiveBlending,
  DoubleSide
} from 'three';
import gsap from 'gsap';
import { ThinkingAnimationConfig, FlashingCoordinate } from '../../types/BrainTypes';
import { FLASHING_COORDINATES } from '../../data/memorySystem';
import thinkingVertexShader from '../../shaders/thinking.vertex.glsl';
import thinkingFragmentShader from '../../shaders/thinking.fragment.glsl';

export class ThinkingAnimation {
  private scene: Scene;
  private camera: Camera;
  private config: ThinkingAnimationConfig;
  private flashing: Points | null = null;
  private isFlashing = false;
  private alphaAnimation = { v: 0.0 };
  private sequenceAnimation = 0;

  constructor(scene: Scene, camera: Camera, config: ThinkingAnimationConfig) {
    this.scene = scene;
    this.camera = camera;
    this.config = config;
    this.initAnimation();
  }

  private initAnimation(): void {
    const geometry = new BufferGeometry();
    const positions: number[] = [];
    const sizes: number[] = [];
    const colors: number[] = [];
    const delays: number[] = [];

    const duration = this.config.flashingDuration;
    const maxPointDelay = 1.5;
    const flashingCoords = Object.values(FLASHING_COORDINATES);

    flashingCoords.forEach((coord, index) => {
      positions.push(coord.x, coord.y, coord.z);
      sizes.push(coord.size);
      delays.push(Math.random() * maxPointDelay, duration);
      
      // Default color
      colors.push(0.17, 0.24, 0.58); // Blue color matching the original
    });

    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aDelayDuration', new Float32BufferAttribute(delays, 2));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setAttribute('size', new Float32BufferAttribute(sizes, 1));

    const material = new ShaderMaterial({
      uniforms: {
        c: { value: 0.9 },
        p: { value: 2.8 },
        glowColor: { value: new Color(0x2c3e93) },
        viewVector: { value: this.camera.position },
        uTime: { value: 0.0 },
        uFadeTime: { value: 0.0 },
        uMouse: { value: new Vector2(0.0) },
        isCustomAlpha: { value: false },
        uAlpha: { value: 0.0 },
        uResolution: { 
          value: new Vector2(window.innerWidth, window.innerHeight) 
        }
      },
      vertexShader: thinkingVertexShader,
      fragmentShader: thinkingFragmentShader,
      blending: AdditiveBlending,
      side: DoubleSide,
      depthTest: false,
      transparent: true
    });

    this.flashing = new Points(geometry, material);
    this.flashing.name = 'thinking-flashing';
    this.scene.add(this.flashing);
  }

  public animationCamera(memoryIndex: number): void {
    if (!this.flashing) return;

    const material = this.flashing.material as ShaderMaterial;
    material.uniforms.uFadeTime.value = 1;
    this.isFlashing = true;

    if (this.alphaAnimation.v === 0.0) {
      gsap.fromTo(this.alphaAnimation, this.config.flashingDuration,
        { v: 0.0 },
        {
          v: 1.0,
          ease: "power1.inOut",
          onStart: () => {
            this.selectMemoryThinking(memoryIndex);
          },
          onUpdate: () => {
            material.uniforms.uAlpha.value = this.alphaAnimation.v;
          }
        }
      );
    } else {
      gsap.fromTo(this.alphaAnimation, this.config.fadeSpeed,
        { v: 1.0 },
        {
          v: 0.0,
          ease: "power1.inOut",
          onUpdate: () => {
            material.uniforms.uAlpha.value = this.alphaAnimation.v;
          },
          onComplete: () => {
            this.thinkingFadeIn(memoryIndex);
          }
        }
      );
    }

    this.flashing.geometry.setDrawRange(0, 1);
  }

  private selectMemoryThinking(memoryIndex: number): void {
    if (!this.flashing) return;

    const flashingKeys = Object.keys(FLASHING_COORDINATES);
    const key = flashingKeys[Math.floor(memoryIndex)];
    const location = FLASHING_COORDINATES[key];
    
    if (!location) return;

    const positions = this.flashing.geometry.attributes.position.array as Float32Array;

    // Update all particle positions to the selected memory location
    for (let i = 0; i < positions.length / 3; i++) {
      positions[i * 3] = location.x;
      positions[i * 3 + 1] = location.y;
      positions[i * 3 + 2] = location.z;
    }

    this.flashing.geometry.attributes.position.needsUpdate = true;
    (this.flashing.material as ShaderMaterial).uniforms.isCustomAlpha.value = true;

    // Animate camera to the memory location if camera position is provided
    if (location.camera && typeof location.camera === 'object') {
      const cameraPos = {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z
      };

      gsap.fromTo(cameraPos, 1.5,
        { x: cameraPos.x, y: cameraPos.y, z: cameraPos.z },
        {
          x: location.camera.x,
          y: location.camera.y,
          z: location.camera.z,
          ease: "power1.inOut",
          onUpdate: () => {
            this.camera.position.set(cameraPos.x, cameraPos.y, cameraPos.z);
          },
          onComplete: () => {
            this.sequenceAnimation += 1;
            this.animationCamera(this.sequenceAnimation);
          }
        }
      );
    }
  }

  private thinkingFadeIn(memoryIndex: number): void {
    gsap.fromTo(this.alphaAnimation, this.config.flashingDuration,
      { v: 0.0 },
      {
        v: 1.0,
        ease: "power1.inOut",
        onUpdate: () => {
          (this.flashing!.material as ShaderMaterial).uniforms.uAlpha.value = this.alphaAnimation.v;
        },
        onStart: () => {
          this.selectMemoryThinking(memoryIndex);
        }
      }
    );
  }

  public isActive(isActive: boolean): void {
    if (!this.flashing) return;

    const material = this.flashing.material as ShaderMaterial;

    if (isActive) {
      const progress = { p: 0.0 };
      gsap.fromTo(progress, this.config.flashingDuration,
        { p: 0.0 },
        {
          p: 1.0,
          ease: "power1.inOut",
          onUpdate: () => {
            material.uniforms.uFadeTime.value = progress.p;
            this.isFlashing = true;
          }
        }
      );
    } else {
      const progress = { p: 1.0 };
      gsap.fromTo(progress, this.config.flashingDuration,
        { p: 1.0 },
        {
          p: 0.0,
          ease: "power1.inOut",
          onUpdate: () => {
            material.uniforms.uFadeTime.value = progress.p;
            this.isFlashing = false;
          }
        }
      );
    }
  }

  public update(camera: Camera, deltaTime: number): void {
    if (!this.flashing) return;

    const material = this.flashing.material as ShaderMaterial;
    material.uniforms.viewVector.value = new Vector3().subVectors(
      camera.position,
      this.flashing.position
    );
    material.uniforms.uTime.value = deltaTime;
  }

  public updateMouse(coordinates: Vector2): void {
    if (!this.flashing) return;
    (this.flashing.material as ShaderMaterial).uniforms.uMouse.value = coordinates;
  }

  public dispose(): void {
    if (this.flashing) {
      this.scene.remove(this.flashing);
      this.flashing.geometry.dispose();
      (this.flashing.material as ShaderMaterial).dispose();
      this.flashing = null;
    }
  }
} 