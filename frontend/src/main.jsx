import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#2c2c25', color: '#e8e8e0', border: '1px solid #45453c', fontFamily: 'DM Sans' },
          success: { iconTheme: { primary: '#d4a017', secondary: '#0d0d0a' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
