import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import '@/ui/theme/tokens.css';
import '@/ui/theme/app.css';

const THEME_KEY = 'tessera-theme';

function readStoredTheme(): string | null {
  try {
    return window.localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

/** Dark is the brand default. On first launch, follow the OS setting; afterwards remember the choice. */
function applyInitialTheme(): void {
  const stored = readStoredTheme();
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  const theme = stored === 'light' || stored === 'dark' ? stored : prefersLight ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
}

applyInitialTheme();

const container = document.getElementById('root');
if (!container) {
  throw new Error('Missing #root element in index.html');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
