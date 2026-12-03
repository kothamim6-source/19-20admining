import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const CHUNK_RELOAD_KEY = 'admint_chunk_reloaded_v1';

async function recoverFromStaleChunk(): Promise<void> {
  try {
    if (window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === '1') {
      return;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
  } catch {
    // ignore storage errors
  }

  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
    }
  } catch {
    // ignore cache cleanup failures
  }

  window.location.reload();
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    void recoverFromStaleChunk();
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reasonText =
      event.reason instanceof Error
        ? event.reason.message
        : typeof event.reason === 'string'
        ? event.reason
        : '';
    if (
      /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(
        reasonText
      )
    ) {
      event.preventDefault();
      void recoverFromStaleChunk();
    }
  });
}

try {
  registerSW({
    immediate: true,
    onRegisterError(err) {
      console.warn('Service worker registration error:', err);
    },
  });
} catch {
  // Ignore SW registration failure in restricted environments
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

