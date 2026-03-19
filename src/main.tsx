import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element not found');

// Global error boundary: catches crashes that would otherwise show a blank white page
window.onerror = (message, _source, _line, _col, error) => {
  rootEl.innerHTML = `
    <div style="
      font-family: monospace; padding: 32px; background: #0e0e0e;
      color: #f4f1eb; height: 100vh; box-sizing: border-box;
    ">
      <p style="color:#c8a96e; font-size:18px; margin-bottom:16px;">
        App failed to start
      </p>
      <pre style="
        background:#1c1c1c; padding:16px; border-radius:4px;
        color:#aaa; white-space:pre-wrap; word-break:break-all;
        font-size:12px; border:1px solid #333;
      ">${error?.stack ?? message}</pre>
      <p style="margin-top:16px; color:#7a7a7a; font-size:12px;">
        Open browser DevTools (F12) → Console tab for more details.
      </p>
    </div>
  `;
};

window.onunhandledrejection = (e) => {
  console.error('Unhandled promise rejection:', e.reason);
};

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
