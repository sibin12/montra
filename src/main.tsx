import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
// Registered before React mounts so an early install prompt is never missed.
import './services/install';
import { App } from './app/App';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
