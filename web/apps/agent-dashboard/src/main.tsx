import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import { Providers } from './app/providers.tsx';
import './shared/i18n';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Providers>
      <App />
    </Providers>
  </React.StrictMode>,
);
