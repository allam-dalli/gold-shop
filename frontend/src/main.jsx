import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-700.css';
import './styles/globals.css';
import App from './App.jsx';
import SyncLocalToServer from './components/SyncLocalToServer';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <SyncLocalToServer />   
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);