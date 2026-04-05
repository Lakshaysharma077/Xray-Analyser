import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster position="top-right" toastOptions={{
        style: { background: '#0d1530', color: '#e2e8f0', border: '1px solid rgba(20,217,196,0.2)', borderRadius: '12px', fontFamily: 'DM Sans, sans-serif', fontSize: '14px' },
        success: { iconTheme: { primary: '#14d9c4', secondary: '#0d1530' } },
        error: { iconTheme: { primary: '#ef4444', secondary: '#0d1530' } },
      }} />
    </BrowserRouter>
  </React.StrictMode>
);
