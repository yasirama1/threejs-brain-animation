import React from 'react';
import { createRoot } from 'react-dom/client';
import BrainAnimation from '../src/components/Brain/Brain';

const App: React.FC = () => {
  return (
    <div className="container">
      <h1>Three.js Brain Animation - Development</h1>
      <p style={{ textAlign: 'center', color: '#ccc' }}>
        Move your mouse over the brain to interact with it
      </p>
      
      <div className="brain-container">
        <BrainAnimation />
      </div>
      
      <div className="controls">
        <p style={{ color: '#666' }}>
          This is your Brain component running in development mode
        </p>
      </div>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
} 