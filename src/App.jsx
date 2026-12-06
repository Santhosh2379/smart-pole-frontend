import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatedBackground } from './components/AnimatedBackground';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastProvider } from './components/Toast';
import { AuthProvider } from './context/AuthContext';
import { HealthProvider } from './context/HealthContext';
import { Dashboard } from './pages/Dashboard';
import { History } from './pages/History';
import { Login } from './pages/Login';

export default function App() {
  return (
    <BrowserRouter>
      <HealthProvider>
        <AuthProvider>
          <ToastProvider>
            <AnimatedBackground />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute>
                    <History />
                  </ProtectedRoute>
                }
              />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </HealthProvider>
    </BrowserRouter>
  );
}
