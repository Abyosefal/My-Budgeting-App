import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register the offline service worker. This is what makes the app (and the
// data already saved in localStorage) keep working with no network at all —
// essential once this is wrapped into an Android APK.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = new URL('sw.js', document.baseURI).toString();
    navigator.serviceWorker.register(swUrl).catch(() => {
      // Offline support just won't be available this session — the app
      // still works fully online, so we fail silently.
    });
  });
}
