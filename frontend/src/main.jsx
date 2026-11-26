import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import './index.css';

// Initialize default theme class immediately to prevent FOUC
try {
  const saved = localStorage.getItem('luxe_theme') || 'light';
  document.documentElement.classList.add(saved);
  document.documentElement.setAttribute('data-theme', saved);
} catch (e) {}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'rgb(var(--color-noir-900-rgb))',
              color: 'rgb(var(--color-noir-100-rgb))',
              border: '1px solid rgb(var(--color-noir-800-rgb))',
              fontFamily: 'DM Sans',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            },
            success: { iconTheme: { primary: '#ea580c', secondary: '#ffffff' } },
          }}
        />
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
