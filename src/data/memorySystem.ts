import { BrainMemorySystem, FlashingCoordinate, MemoryMapping } from '../types/BrainTypes';

export const MEMORY_REGIONS: BrainMemorySystem = {
  affective: {
    id: 'affective',
    name: 'Affective Memory',
    coordinates: { x: -100, y: -30, z: 0 },
    camera: { x: -236.14, y: -15.37, z: -221.52 },
    color: '#ff6f61',
    particles: new Float32Array()
  },
  analytic: {
    id: 'analytic',
    name: 'Analytic Memory',
    coordinates: { x: -80, y: 20, z: 0 },
    camera: { x: -231.73, y: -17.55, z: -221.20 },
    color: '#963cbd',
    particles: new Float32Array()
  },
  process: {
    id: 'process',
    name: 'Process Memory',
    coordinates: { x: -50, y: 75, z: 0 },
    camera: { x: -152.60, y: 152.71, z: 237.33 },
    color: '#c5299b',
    particles: new Float32Array()
  },
  semantic: {
    id: 'semantic',
    name: 'Semantic Memory',
    coordinates: { x: 20, y: -30, z: 65 },
    camera: { x: 100.93, y: -0.94, z: -238.15 },
    color: '#feae51',
    particles: new Float32Array()
  },
  episodic: {
    id: 'episodic',
    name: 'Episodic Memory',
    coordinates: { x: 92, y: 45, z: 0 },
    camera: { x: 144.0, y: 30.0, z: 284.6 },
    color: '#84ccff',
    particles: new Float32Array()
  }
};

export const FLASHING_COORDINATES: Record<string, FlashingCoordinate> = {
  episodic: {
    x: 92,
    y: 45,
    z: 0,
    size: 50.0,
    camera: { x: 144.0, y: 30.0, z: 284.6 }
  },
  semanticRight: {
    x: 20,
    y: -30,
    z: 65,
    size: 50.0,
    camera: { x: 100.93, y: -0.94, z: -238.15 }
  },
  analytic: {
    x: -80,
    y: 20,
    z: 0,
    size: 50.0,
    camera: { x: -231.73, y: -17.55, z: -221.20 }
  },
  process: {
    x: -50,
    y: 75,
    z: 0,
    size: 50.0,
    camera: { x: -152.60, y: 152.71, z: 237.33 }
  },
  affective: {
    x: -100,
    y: -30,
    z: 0,
    size: 50.0,
    camera: { x: -236.14, y: -15.37, z: -221.52 }
  },
  semanticLeft: {
    x: 20,
    y: -30,
    z: -65,
    size: 50.0,
    camera: { x: 100.93, y: -0.94, z: -238.15 }
  }
};

export const MEMORY_MAPPING: MemoryMapping[] = [
  { id: 'IntentFAQ', group: 'semantic' },
  { id: 'SocialTalk', group: 'semantic' },
  { id: 'FAQ', group: 'semantic' },
  { id: 'Semnet', group: 'semantic' },
  { id: 'Escalate', group: 'semantic' },
  { id: 'EpisodicMemory', group: 'episodic' },
  { id: 'Affective', group: 'affective' },
  { id: 'AIML', group: 'affective' },
  { id: 'Bpn', group: 'process' },
  { id: 'Cqa', group: 'analytic' },
  { id: 'EQA', group: 'analytic' },
  { id: 'LogicNet', group: 'analytic' }
];

export const DEFAULT_BRAIN_CONFIG = {
  bubbles: {
    particleCount: 100000,
    maxBubbles: 1000,
    bubbleSize: 20.0,
    animationDuration: 2.5,
    colors: ['#ff6f61', '#963cbd', '#c5299b', '#feae51', '#84ccff']
  },
  thinking: {
    flashingDuration: 2.5,
    fadeSpeed: 1.0,
    intensity: 0.9
  },
  particles: {
    particleCount: 50000,
    morphDuration: 5.9,
    xrayIntensity: 0.3,
    rotationSpeed: 0.5
  },
  enableAutoDemo: true,
  demoInterval: 9000,
  enableOrbitControls: true,
  autoRotate: true
};

// Mock test data for demo purposes
export const TEST_MEMORY_ACTIVATIONS = [
  {
    winner: 'analytic',
    winnerGroup: 'analytic' as const,
    subsystemResults: [
      { subsystem: 'LogicNet', confidence: 0.95, data: {} },
      { subsystem: 'Cqa', confidence: 0.87, data: {} }
    ]
  },
  {
    winner: 'semantic',
    winnerGroup: 'semantic' as const,
    subsystemResults: [
      { subsystem: 'FAQ', confidence: 0.92, data: {} },
      { subsystem: 'Semnet', confidence: 0.88, data: {} }
    ]
  },
  {
    winner: 'episodic',
    winnerGroup: 'episodic' as const,
    subsystemResults: [
      { subsystem: 'EpisodicMemory', confidence: 0.89, data: {} }
    ]
  },
  {
    winner: 'affective',
    winnerGroup: 'affective' as const,
    subsystemResults: [
      { subsystem: 'Affective', confidence: 0.91, data: {} },
      { subsystem: 'AIML', confidence: 0.83, data: {} }
    ]
  },
  {
    winner: 'process',
    winnerGroup: 'process' as const,
    subsystemResults: [
      { subsystem: 'Bpn', confidence: 0.86, data: {} }
    ]
  }
]; 