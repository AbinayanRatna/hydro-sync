import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import UserSignupPage from './pages/UserSignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AddDevicePage from './pages/AddDevicePage';
import DashboardPage from './pages/DashboardPage';

function PrivateRoute({ children }) {
  const auth = localStorage.getItem('hsUser');
  return auth ? children : <Navigate to="/" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/signup" element={<UserSignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/forgotPassword/reset" element={<ForgotPasswordPage />} />
      <Route path="/add-device" element={<PrivateRoute><AddDevicePage /></PrivateRoute>} />
      <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
