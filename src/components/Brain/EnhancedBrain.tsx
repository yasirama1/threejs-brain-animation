import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react';
import {
  Scene,
  WebGLRenderer,
  PerspectiveCamera,
  AmbientLight,
  SpotLight,
  PlaneGeometry,
  MeshPhongMaterial,
  Mesh,
  Color,
  Vector2,
  Vector3,
  Raycaster,
  Clock,
  LoadingManager,
  PCFSoftShadowMap
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import Stats from 'stats.js';
import gsap from 'gsap';

import { BrainAnimationConfig } from '../../types/BrainTypes';
import { MEMORY_REGIONS, DEFAULT_BRAIN_CONFIG, TEST_MEMORY_ACTIVATIONS } from '../../data/memorySystem';
import { BubblesAnimation } from '../animations/BubblesAnimation';
import { ThinkingAnimation } from '../animations/ThinkingAnimation';
import brainModel from '../../static/brain.glb';

interface EnhancedBrainProps extends React.HTMLAttributes<HTMLDivElement> {
  config?: Partial<BrainAnimationConfig>;
  enableAutoDemo?: boolean;
  enableGUI?: boolean;
}

interface EnhancedBrainRef {
  triggerMemoryActivation: (activationIndex: number) => void;
  getMemoryRegions: () => typeof MEMORY_REGIONS;
  getTestActivations: () => typeof TEST_MEMORY_ACTIVATIONS;
}

const EnhancedBrain = React.forwardRef<EnhancedBrainRef, EnhancedBrainProps>(({ 
  config: userConfig, 
  enableAutoDemo = true,
  enableGUI = false,
  ...props 
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<Stats | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isInitializedRef = useRef(false);
  const clockRef = useRef<Clock>(new Clock());
  const autoDemoTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentDemoIndexRef = useRef(0);

  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });

  const config = useMemo(() => ({
    ...DEFAULT_BRAIN_CONFIG,
    ...userConfig
  }), [userConfig]);

  const threeRef = useRef({
    scene: null as Scene | null,
    camera: null as PerspectiveCamera | null,
    renderer: null as WebGLRenderer | null,
    raycaster: null as Raycaster | null,
    orbitControls: null as OrbitControls | null,
    brain: null as Mesh | null,
    floor: null as Mesh | null,
    ambientLight: null as AmbientLight | null,
    spotLight: null as SpotLight | null,
  });

  const animationsRef = useRef({
    bubbles: null as BubblesAnimation | null,
    thinking: null as ThinkingAnimation | null,
  });

  const mouseRef = useRef(new Vector2());
  const loadingManagerRef = useRef<LoadingManager | null>(null);
  const gltfLoaderRef = useRef<GLTFLoader | null>(null);

  const initThreeApp = useCallback(() => {
    if (isInitializedRef.current || !containerRef.current) return;

    isInitializedRef.current = true;

    // Scene setup
    threeRef.current.scene = new Scene();
    threeRef.current.camera = new PerspectiveCamera(75, size.width / size.height, 0.1, 2000);
    threeRef.current.camera.position.set(0, 0, 380);

    // Renderer setup
    threeRef.current.renderer = new WebGLRenderer({
      alpha: true,
      antialias: window.devicePixelRatio === 1,
    });

    threeRef.current.renderer.setSize(size.width, size.height);
    threeRef.current.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio));
    threeRef.current.renderer.shadowMap.enabled = true;
    threeRef.current.renderer.shadowMap.type = PCFSoftShadowMap;

    containerRef.current.appendChild(threeRef.current.renderer.domElement);

    // Controls setup
    if (config.enableOrbitControls) {
      threeRef.current.orbitControls = new OrbitControls(
        threeRef.current.camera, 
        threeRef.current.renderer.domElement
      );
      threeRef.current.orbitControls.enableDamping = true;
      threeRef.current.orbitControls.dampingFactor = 0.05;
      threeRef.current.orbitControls.maxDistance = 700;
      threeRef.current.orbitControls.autoRotate = config.autoRotate;
      threeRef.current.orbitControls.autoRotateSpeed = config.particles.rotationSpeed;
    }

    threeRef.current.raycaster = new Raycaster();

    // Lighting setup
    addLighting();

    // Floor setup
    addFloor();

    // Stats setup
    if (enableGUI) {
      statsRef.current = new Stats();
      statsRef.current.showPanel(0);
      containerRef.current.appendChild(statsRef.current.dom);
    }

    // Loading manager
    loadingManagerRef.current = new LoadingManager();
    loadingManagerRef.current.onLoad = () => {
      document.documentElement.classList.add('model-loaded');
      startIntroAnimation();
    };
    gltfLoaderRef.current = new GLTFLoader(loadingManagerRef.current);

    loadModel().then(() => {
      initAnimations();
      addListeners();
      animate();
      
      if (enableAutoDemo) {
        startAutoDemo();
      }
    });
  }, [size.width, size.height, config, enableAutoDemo, enableGUI]);

  const addLighting = useCallback(() => {
    if (!threeRef.current.scene) return;

    // Ambient light
    threeRef.current.ambientLight = new AmbientLight(0xb8c5cf, 0);
    threeRef.current.scene.add(threeRef.current.ambientLight);

    // Spot light
    threeRef.current.spotLight = new SpotLight(
      0xb8c5cf,
      1.45,
      175,
      Math.PI / 2,
      0.0,
      0.0
    );
    threeRef.current.spotLight.position.set(0, 500, -10);
    threeRef.current.spotLight.castShadow = true;

    // Shadow setup
    threeRef.current.spotLight.shadow.camera.fov = 54;
    threeRef.current.spotLight.shadow.camera.aspect = size.width / size.height;
    threeRef.current.spotLight.shadow.camera.near = 1;
    threeRef.current.spotLight.shadow.camera.far = 2000;
    threeRef.current.spotLight.shadow.bias = -0.000222;
    threeRef.current.spotLight.shadow.mapSize.width = 1024;
    threeRef.current.spotLight.shadow.mapSize.height = 1024;

    threeRef.current.scene.add(threeRef.current.spotLight);
  }, [size.width, size.height]);

  const addFloor = useCallback(() => {
    if (!threeRef.current.scene) return;

    const geometry = new PlaneGeometry(20000, 20000);
    const material = new MeshPhongMaterial({
      opacity: 0.1,
      transparent: true,
    });
    
    threeRef.current.floor = new Mesh(geometry, material);
    threeRef.current.floor.receiveShadow = true;
    threeRef.current.floor.position.y = -160;
    threeRef.current.floor.rotation.x = -0.5 * Math.PI;
    threeRef.current.scene.add(threeRef.current.floor);
  }, []);

  const loadModel = useCallback(() => {
    return new Promise<void>((resolve) => {
      if (gltfLoaderRef.current && threeRef.current.scene) {
        gltfLoaderRef.current.load(brainModel, (gltf) => {
          threeRef.current.brain = gltf.scene.children[0] as Mesh;
          threeRef.current.brain.castShadow = true;
          threeRef.current.brain.frustumCulled = false;
          
          // Hide the original brain model since we'll use particle systems
          threeRef.current.brain.visible = false;
          threeRef.current.scene!.add(threeRef.current.brain);
          
          resolve();
        });
      }
    });
  }, []);

  const initAnimations = useCallback(() => {
    if (!threeRef.current.scene || !threeRef.current.camera) return;

    // Initialize bubbles animation
    animationsRef.current.bubbles = new BubblesAnimation(
      threeRef.current.scene,
      threeRef.current.camera,
      MEMORY_REGIONS,
      config.bubbles
    );

    // Initialize thinking animation
    animationsRef.current.thinking = new ThinkingAnimation(
      threeRef.current.scene,
      threeRef.current.camera,
      config.thinking
    );
  }, [config.bubbles, config.thinking]);

  const startIntroAnimation = useCallback(() => {
    if (!threeRef.current.camera) return;

    const progress = { p: 1000 };
    gsap.fromTo(progress, 6.5, 
      { p: 1000 }, 
      {
        p: 380,
        ease: "power4.inOut",
        onUpdate: () => {
          threeRef.current.camera!.position.z = progress.p;
        },
        onComplete: () => {
          // Enable orbit controls after intro
          if (threeRef.current.orbitControls) {
            threeRef.current.orbitControls.maxDistance = 700;
            threeRef.current.orbitControls.autoRotate = config.autoRotate;
          }
        }
      }
    );
  }, [config.autoRotate]);

  const startAutoDemo = useCallback(() => {
    if (!enableAutoDemo) return;

    const runDemoSequence = () => {
      const currentActivation = TEST_MEMORY_ACTIVATIONS[currentDemoIndexRef.current];
      
      if (animationsRef.current.thinking) {
        animationsRef.current.thinking.isActive(true);
      }

      setTimeout(() => {
        if (animationsRef.current.bubbles) {
          animationsRef.current.bubbles.updateSubSystem(currentActivation);
        }

        if (animationsRef.current.thinking) {
          animationsRef.current.thinking.isActive(false);
        }
      }, 2000);

      currentDemoIndexRef.current = 
        (currentDemoIndexRef.current + 1) % TEST_MEMORY_ACTIVATIONS.length;
    };

    // Start the demo after initial load
    setTimeout(() => {
      runDemoSequence();
      autoDemoTimerRef.current = setInterval(runDemoSequence, config.demoInterval);
    }, 3000);
  }, [enableAutoDemo, config.demoInterval]);

  const animate = useCallback(() => {
    if (!isInitializedRef.current) return;

    if (statsRef.current) statsRef.current.begin();
    
    const deltaTime = clockRef.current.getDelta();
    update(deltaTime);
    render();
    
    if (statsRef.current) statsRef.current.end();
    animationFrameRef.current = requestAnimationFrame(animate);
  }, []);

  const update = useCallback((deltaTime: number) => {
    if (threeRef.current.orbitControls) {
      threeRef.current.orbitControls.update();
    }

    if (threeRef.current.camera) {
      threeRef.current.camera.lookAt(0, 0, 0);
      threeRef.current.camera.updateProjectionMatrix();
    }

    // Update animations
    if (animationsRef.current.bubbles) {
      animationsRef.current.bubbles.update(threeRef.current.camera!);
    }

    if (animationsRef.current.thinking) {
      animationsRef.current.thinking.update(threeRef.current.camera!, deltaTime);
    }
  }, []);

  const render = useCallback(() => {
    if (threeRef.current.renderer && threeRef.current.scene && threeRef.current.camera) {
      threeRef.current.renderer.render(threeRef.current.scene, threeRef.current.camera);
    }
  }, []);

  const addListeners = useCallback(() => {
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('mousemove', onMousemove, { passive: true });
  }, []);

  const removeListeners = useCallback(() => {
    window.removeEventListener('resize', onResize);
    window.removeEventListener('mousemove', onMousemove);
  }, []);

  const onMousemove = useCallback((e: MouseEvent) => {
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / size.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / size.height) * 2 + 1;

    mouseRef.current.set(x, y);

    // Update animations with mouse position
    if (animationsRef.current.bubbles) {
      animationsRef.current.bubbles.updateMouse(new Vector2(e.clientX, e.clientY));
    }

    if (animationsRef.current.thinking) {
      animationsRef.current.thinking.updateMouse(new Vector2(e.clientX, e.clientY));
    }

    // Camera following mouse (subtle effect)
    if (threeRef.current.camera) {
      gsap.to(threeRef.current.camera.position, {
        x: x * 20,
        y: -y * 20,
        duration: 1.0,
      });
    }
  }, [size.width, size.height]);

  const onResize = useCallback(() => {
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;
    
    setSize({ width: newWidth, height: newHeight });

    if (threeRef.current.camera && threeRef.current.renderer) {
      threeRef.current.camera.aspect = newWidth / newHeight;
      threeRef.current.camera.updateProjectionMatrix();
      threeRef.current.renderer.setSize(newWidth, newHeight);
    }
  }, []);

  // Public API for manual control
  const triggerMemoryActivation = useCallback((activationIndex: number) => {
    if (activationIndex >= 0 && activationIndex < TEST_MEMORY_ACTIVATIONS.length) {
      const activation = TEST_MEMORY_ACTIVATIONS[activationIndex];
      
      if (animationsRef.current.thinking) {
        animationsRef.current.thinking.isActive(true);
      }

      setTimeout(() => {
        if (animationsRef.current.bubbles) {
          animationsRef.current.bubbles.updateSubSystem(activation);
        }

        if (animationsRef.current.thinking) {
          animationsRef.current.thinking.isActive(false);
        }
      }, 1000);
    }
  }, []);

  // Expose public methods
  React.useImperativeHandle(ref, () => ({
    triggerMemoryActivation,
    getMemoryRegions: () => MEMORY_REGIONS,
    getTestActivations: () => TEST_MEMORY_ACTIVATIONS,
  }), [triggerMemoryActivation]);

  useEffect(() => {
    initThreeApp();

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      if (autoDemoTimerRef.current) {
        clearInterval(autoDemoTimerRef.current);
      }

      // Dispose animations
      if (animationsRef.current.bubbles) {
        animationsRef.current.bubbles.dispose();
      }

      if (animationsRef.current.thinking) {
        animationsRef.current.thinking.dispose();
      }

      removeListeners();
      isInitializedRef.current = false;
    };
  }, [initThreeApp, removeListeners]);

  useEffect(() => {
    onResize();
  }, [size, onResize]);

  return (
    <div 
      {...props} 
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        ...props.style
      }}
    />
  );
});

EnhancedBrain.displayName = 'EnhancedBrain';

export default EnhancedBrain; 