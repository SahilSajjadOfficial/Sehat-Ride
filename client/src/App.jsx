import { Navigate, Route, Routes } from 'react-router';
import LoginPage from './shared/auth/LoginPage.jsx';
import SignupPage from './caller/signup/SignupPage.jsx';
import AdminLoginPage from './admin/login/AdminLoginPage.jsx';

// Page routes: which component shows for which URL.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
    </Routes>
  );
}
