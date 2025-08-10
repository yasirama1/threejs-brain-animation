export interface MemoryRegion {
  id: string;
  name: string;
  coordinates: {
    x: number;
    y: number;
    z: number;
  };
  camera?: {
    x: number;
    y: number;
    z: number;
  };
  color: string;
  particles: Float32Array;
}

export interface BrainMemorySystem {
  affective: MemoryRegion;
  analytic: MemoryRegion;
  process: MemoryRegion;
  semantic: MemoryRegion;
  episodic: MemoryRegion;
}

export interface FlashingCoordinate {
  x: number;
  y: number;
  z: number;
  size: number;
  camera: {
    x: number;
    y: number;
    z: number;
  };
}

export interface BubblesAnimationConfig {
  particleCount: number;
  maxBubbles: number;
  bubbleSize: number;
  animationDuration: number;
  colors: string[];
}

export interface ThinkingAnimationConfig {
  flashingDuration: number;
  fadeSpeed: number;
  intensity: number;
}

export interface ParticleSystemConfig {
  particleCount: number;
  morphDuration: number;
  xrayIntensity: number;
  rotationSpeed: number;
}

export interface AnimationMode {
  id: string;
  name: string;
  active: boolean;
}

export interface BrainAnimationConfig {
  bubbles: BubblesAnimationConfig;
  thinking: ThinkingAnimationConfig;
  particles: ParticleSystemConfig;
  enableAutoDemo: boolean;
  demoInterval: number;
  enableOrbitControls: boolean;
  autoRotate: boolean;
}

export interface MemoryMapping {
  id: string;
  group: keyof BrainMemorySystem;
}

export interface SubsystemResult {
  subsystem: string;
  confidence: number;
  data: any;
}

export interface MemoryActivation {
  winner: string;
  winnerGroup: keyof BrainMemorySystem;
  subsystemResults: SubsystemResult[];
} 