import React from 'react';
import { createRoot } from 'react-dom/client';
import EnhancedBrain from '../src/components/Brain/EnhancedBrain';
import { TEST_MEMORY_ACTIVATIONS } from '../src/data/memorySystem';

const App: React.FC = () => {

  return (
    <div className="app-container">
      <div className="brain-container">
        <EnhancedBrain 
          enableAutoDemo={true}
          enableGUI={true}
          config={{
            enableAutoDemo: true,
            demoInterval: 8000,
            enableOrbitControls: true,
            autoRotate: true,
            bubbles: {
              particleCount: 50000,
              maxBubbles: 500,
              bubbleSize: 25.0,
              animationDuration: 2.5,
              colors: ['#ff6f61', '#963cbd', '#c5299b', '#feae51', '#84ccff']
            }
          }}
        />
      </div>
      
      <div className="ui-overlay">
        <div className="header">
          <h1>Enhanced Three.js Brain Animation</h1>
          <p>Advanced brain animation with memory regions, bubbles, and thinking effects</p>
        </div>
        
        <div className="controls">
          <h3>Enhanced Brain Animation</h3>
          <div className="control-buttons">
            <div className="info-note">
              The brain animation runs automatically, cycling through different memory regions:
            </div>
            {TEST_MEMORY_ACTIVATIONS.map((activation, index) => (
              <div
                key={index}
                className={`memory-info memory-${activation.winnerGroup}`}
              >
                {activation.winnerGroup.charAt(0).toUpperCase() + activation.winnerGroup.slice(1)} Memory
              </div>
            ))}
          </div>
          
          <div className="info">
            <h4>Features:</h4>
            <ul>
              <li>🧠 Interactive brain particle system</li>
              <li>💭 Memory region highlighting</li>
              <li>✨ Bubbles animation with floating particles</li>
              <li>⚡ Thinking animation with flashing effects</li>
              <li>🎯 Winner detection and highlighting</li>
              <li>🔄 Auto-demo mode</li>
              <li>🎮 Orbit controls with auto-rotation</li>
              <li>💡 Advanced lighting and shadows</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
} 