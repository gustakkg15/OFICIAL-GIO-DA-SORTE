import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import App from './App.tsx';
import { LanguageProvider } from './i18n/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ui/motion';
import './index.css';

// Ignore errors injected strictly by third-party browser extensions (e.g., MetaMask inpage.js)
// or disabled Vite HMR WebSocket probes so they never disrupt the GIO DA SORTE runtime.
function isBrowserExtensionError(message: string, sourceOrStack: string): boolean {
  const combined = `${message}\n${sourceOrStack}`;
  return (
    combined.includes('chrome-extension://') ||
    combined.includes('moz-extension://') ||
    combined.includes('safari-extension://') ||
    combined.includes('Failed to connect to MetaMask') ||
    combined.includes('@vite/client') ||
    combined.includes('WebSocket closed without opened') ||
    combined.includes('[vite] failed to connect to websocket')
  );
}

window.addEventListener(
  'unhandledrejection',
  (event) => {
    const reason = event.reason as { message?: string; stack?: string } | string | undefined;
    const message = typeof reason === 'string' ? reason : reason?.message || '';
    const stack = typeof reason === 'object' && reason?.stack ? reason.stack : '';
    if (isBrowserExtensionError(message, stack)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true
);

window.addEventListener(
  'error',
  (event) => {
    const message = event.message || '';
    const source = `${event.filename || ''}\n${event.error?.stack || ''}`;
    if (isBrowserExtensionError(message, source)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true
);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </LanguageProvider>
    </MotionConfig>
  </ErrorBoundary>
);
