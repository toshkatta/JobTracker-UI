import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/App.tsx';

import '@fontsource-variable/inter';
import '@/app/styles/tokens.css';
import '@/app/styles/reset.css';
import '@/app/styles/base.css';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('The #root element is missing from index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
