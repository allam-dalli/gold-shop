import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-700.css';
import './styles/globals.css';
import App from './App.jsx';

// Keep local-to-server synchronization out of the initial public-page bundle.
// It is only needed after a user has been authenticated.
const SyncLocalToServer = lazy(() => import('./components/SyncLocalToServer'));

function AuthenticatedSync() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <Suspense fallback={null}>
      <SyncLocalToServer />
    </Suspense>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <AuthenticatedSync />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
