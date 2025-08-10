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
import { 
  BrainMemorySystem, 
  MemoryActivation, 
  BubblesAnimationConfig,
  MemoryMapping
} from '../../types/BrainTypes';
import { MEMORY_REGIONS, MEMORY_MAPPING } from '../../data/memorySystem';
import bubblesVertexShader from '../../shaders/bubbles.vertex.glsl';
import bubblesFragmentShader from '../../shaders/bubbles.fragment.glsl';

export class BubblesAnimation {
  private scene: Scene;
  private camera: Camera;
  private config: BubblesAnimationConfig;
  private memoryRegions: BrainMemorySystem;
  private bubbles: Points | null = null;
  private isFlashing = false;
  private isBubblesInserted = false;
  private winner = '';
  private winnerGroup = '';
  private firstCameraReposition = false;

  constructor(
    scene: Scene, 
    camera: Camera, 
    memoryRegions: BrainMemorySystem,
    config: BubblesAnimationConfig
  ) {
    this.scene = scene;
    this.camera = camera;
    this.memoryRegions = memoryRegions;
    this.config = config;
    this.initAnimation();
  }

  private initAnimation(): void {
    const particles = this.config.particleCount;
    const geometry = new BufferGeometry();
    
    const positions: number[] = [];
    const sizes: number[] = [];
    const colors: number[] = [];
    const delays: number[] = [];
    const bubbles: number[] = [];
    const memory: number[] = [];
    
    const duration = this.config.animationDuration;
    const maxPointDelay = 1.5;
    const memoryRegionKeys = Object.keys(this.memoryRegions) as (keyof BrainMemorySystem)[];

    // Generate particles for each memory region
    for (let i = 0; i < particles; i++) {
      const regionIndex = Math.floor(Math.random() * memoryRegionKeys.length);
      const regionKey = memoryRegionKeys[regionIndex];
      const region = this.memoryRegions[regionKey];
      
      // Use brain region coordinates (would normally come from loaded brain model)
      const x = region.coordinates.x + (Math.random() - 0.5) * 100;
      const y = region.coordinates.y + (Math.random() - 0.5) * 100;
      const z = region.coordinates.z + (Math.random() - 0.5) * 100;

      positions.push(x, y, z);
      memory.push(x, y, z, regionIndex);

      sizes[i] = Math.random() * (this.config.bubbleSize - 10) + 10;
      
      // Create occasional bubbles that float up
      if (i % 100 === 0) {
        const altitude = Math.random() * 150 + 100 + y;
        bubbles.push(x, altitude, z, 1.0);
      } else {
        bubbles.push(x, y, z, 0.0);
      }

      delays.push(Math.random() * maxPointDelay, duration);
      
      // Set region colors
      const color = new Color(region.color);
      colors.push(color.r, color.g, color.b);
    }

    // Set geometry attributes
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aDelayDuration', new Float32BufferAttribute(delays, 2));
    geometry.setAttribute('bubbles', new Float32BufferAttribute(bubbles, 4));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setAttribute('size', new Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('aMemory', new Float32BufferAttribute(memory, 4));

    // Create shader material
    const material = new ShaderMaterial({
      uniforms: {
        c: { value: 0.9 },
        p: { value: 2.8 },
        glowColor: { value: new Color(0x2C3E93) },
        viewVector: { value: this.camera.position },
        uTime: { value: 0.0 },
        uSlowTime: { value: 0.0 },
        uBubblesUp: { value: 0.0 },
        uIsFlashing: { value: false },
        isWinnerActive: { value: false },
        uWinnerSelected: { value: 0.0 },
        uWinnerAlpha: { value: 0.0 },
        uFlashingAlpha: { value: 0.0 },
        uMouse: { value: new Vector2(0.0, 0.0) }
      },
      vertexShader: bubblesVertexShader,
      fragmentShader: bubblesFragmentShader,
      blending: AdditiveBlending,
      side: DoubleSide,
      depthTest: false,
      vertexColors: false,
      transparent: true
    });

    this.bubbles = new Points(geometry, material);
    this.bubbles.name = 'bubbles-memory';
    this.scene.add(this.bubbles);
  }

  public updateSubSystem(memoryActivation: MemoryActivation): void {
    if (!this.bubbles) return;

    this.winner = memoryActivation.winner;
    this.winnerGroup = memoryActivation.winnerGroup;

    // Animate bubbles down first
    const progress = { p: 1.0 };
    gsap.fromTo(progress, this.config.animationDuration, 
      { p: 1.0 }, 
      {
        p: 0.0,
        ease: "power1.inOut",
        onUpdate: () => {
          this.updateBubbleUp(progress.p);
        },
        onStart: () => {
          if (this.firstCameraReposition) {
            this.animate(false);
          }
        },
        onComplete: () => {
          this.getBubblesSelected(memoryActivation);
          this.animate(true);
          this.firstCameraReposition = true;
        }
      }
    );
  }

  private getBubblesSelected(activation: MemoryActivation): void {
    if (!this.bubbles) return;

    const bubblesAttr = this.bubbles.geometry.attributes.bubbles.array as Float32Array;
    const memoryRegionKeys = Object.keys(this.memoryRegions) as (keyof BrainMemorySystem)[];
    
    // Create new bubble positions for the activated memories
    const bubbleList: number[] = [];
    
    activation.subsystemResults.forEach((result) => {
      const mapping = MEMORY_MAPPING.find(m => m.id === result.subsystem);
      const memoryGroup = mapping?.group || 'episodic';
      const region = this.memoryRegions[memoryGroup];
      
      const x = region.coordinates.x + (Math.random() - 0.5) * 50;
      const y = region.coordinates.y + Math.random() * 150 + 120;
      const z = region.coordinates.z + (Math.random() - 0.5) * 50;
      
      const isWinner = activation.winner === result.subsystem;
      const altitude = isWinner ? 200 : y;
      const bubbleType = isWinner ? 3.0 : 2.0; // 3.0 for winner, 2.0 for memory
      
      bubbleList.push(x, altitude, z, bubbleType);
    });

    // Update bubble positions
    let memoryPos = 0;
    for (let i = 0; i < bubblesAttr.length / 4; i++) {
      const w = bubblesAttr[i * 4 + 3];
      
      if ((w === 2.0 || w === 3.0) && memoryPos < bubbleList.length / 4) {
        bubblesAttr[i * 4 + 0] = bubbleList[memoryPos * 4 + 0];
        bubblesAttr[i * 4 + 1] = bubbleList[memoryPos * 4 + 1];
        bubblesAttr[i * 4 + 2] = bubbleList[memoryPos * 4 + 2];
        bubblesAttr[i * 4 + 3] = bubbleList[memoryPos * 4 + 3];
        memoryPos++;
      }
    }

    this.bubbles.geometry.attributes.bubbles.needsUpdate = true;
  }

  private animate(isActive: boolean): void {
    if (!this.bubbles) return;

    if (!this.isFlashing) {
      this.flashingAnimation(true);
    }

    const progress = { p: isActive ? 0.0 : 1.0, camera: isActive ? 0.0 : 0.5 };
    const target = { p: isActive ? 1.0 : 0.0, camera: isActive ? 0.5 : 0.0 };

    gsap.fromTo(progress, this.config.animationDuration,
      progress,
      {
        ...target,
        ease: "power1.inOut",
        onUpdate: () => {
          this.updateBubbleUp(progress.p);
          // Camera animation would go here if orbit controls were available
        },
        onComplete: () => {
          if (isActive) {
            this.isWinnerActive(true);
          }
        },
        onStart: () => {
          if (!isActive) {
            this.isWinnerActive(false);
          }
        }
      }
    );
  }

  private isWinnerActive(status: boolean): void {
    if (!this.bubbles) return;

    const memoryRegionKeys = Object.keys(this.memoryRegions) as (keyof BrainMemorySystem)[];
    const winnerIndex = memoryRegionKeys.findIndex(key => key === this.winnerGroup);
    const material = this.bubbles.material as ShaderMaterial;

    if (status && winnerIndex >= 0) {
      const progress = { p: 0.0 };
      gsap.fromTo(progress, this.config.animationDuration,
        { p: 0.0 },
        {
          p: 1.0,
          ease: "power1.inOut",
          onUpdate: () => {
            material.uniforms.uWinnerAlpha.value = progress.p;
          },
          onStart: () => {
            material.uniforms.uWinnerSelected.value = winnerIndex;
            material.uniforms.isWinnerActive.value = true;
          }
        }
      );
    } else {
      const progress = { p: 1.0 };
      gsap.fromTo(progress, this.config.animationDuration,
        { p: 1.0 },
        {
          p: 0.0,
          ease: "power1.inOut",
          onUpdate: () => {
            material.uniforms.uWinnerAlpha.value = progress.p;
          },
          onComplete: () => {
            material.uniforms.isWinnerActive.value = false;
            material.uniforms.uWinnerSelected.value = 0.0;
          }
        }
      );
    }
  }

  private flashingAnimation(isActive: boolean): void {
    if (!this.bubbles) return;

    const material = this.bubbles.material as ShaderMaterial;
    material.uniforms.uIsFlashing.value = isActive;
    
    if (isActive) {
      const progress = { p: 0.0 };
      gsap.fromTo(progress, this.config.animationDuration,
        { p: 0.0 },
        {
          p: 1.0,
          ease: "power1.inOut",
          onUpdate: () => {
            material.uniforms.uFlashingAlpha.value = progress.p;
            this.isFlashing = true;
          }
        }
      );
    } else {
      const progress = { p: 1.0 };
      gsap.fromTo(progress, this.config.animationDuration,
        { p: 1.0 },
        {
          p: 0.0,
          ease: "power1.inOut",
          onUpdate: () => {
            material.uniforms.uFlashingAlpha.value = progress.p;
            this.isFlashing = false;
          }
        }
      );
    }
  }

  public update(camera: Camera): void {
    if (!this.bubbles) return;

    const material = this.bubbles.material as ShaderMaterial;
    material.uniforms.viewVector.value = new Vector3().subVectors(
      camera.position, 
      this.bubbles.position
    );
    material.uniforms.uTime.value += 1 / 20;
    material.uniforms.uSlowTime.value += 1 / 400;
  }

  public updateBubbleUp(val: number): void {
    if (!this.bubbles) return;
    (this.bubbles.material as ShaderMaterial).uniforms.uBubblesUp.value = val;
  }

  public updateMouse(coordinates: Vector2): void {
    if (!this.bubbles) return;
    (this.bubbles.material as ShaderMaterial).uniforms.uMouse.value = coordinates;
  }

  public dispose(): void {
    if (this.bubbles) {
      this.scene.remove(this.bubbles);
      this.bubbles.geometry.dispose();
      (this.bubbles.material as ShaderMaterial).dispose();
      this.bubbles = null;
    }
  }
} 