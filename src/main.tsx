import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useGLTF } from '@react-three/drei';
import './styles/index.css';
import App from './App';
import { configureModelLoader, resolveModelUrl } from './scene/models/loadModel';
import { MINIFIG_MODEL_PATH } from './scene/models/registry';

const minifigUrl = MINIFIG_MODEL_PATH && resolveModelUrl(MINIFIG_MODEL_PATH);
if (minifigUrl) useGLTF.preload(minifigUrl, false, false, configureModelLoader);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
