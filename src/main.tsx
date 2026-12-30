// Loaded before the components' styles, so those win over a base rule that is
// equally specific.
import '@fontsource-variable/inter';
import '@/app/styles/tokens.css';
import '@/app/styles/reset.css';
import '@/app/styles/base.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/App.tsx';
import { keepTabTitle } from '@/shared/page/tabTitle.ts';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('The #root element is missing from index.html');
}

keepTabTitle();
createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
