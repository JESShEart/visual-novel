import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import './index.css';
import {startAudioOnFirstGesture} from './user-interface/audio';
import {startPwa} from './user-interface/pwa';

startPwa();
startAudioOnFirstGesture();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App/>
  </StrictMode>,
);
