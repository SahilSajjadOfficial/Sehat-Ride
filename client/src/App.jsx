import { Navigate, Route, Routes } from 'react-router';
import LoginPage from './shared/auth/LoginPage.jsx';
import RequireRole from './shared/auth/RequireRole.jsx';
import UnauthorizedPage from './shared/auth/UnauthorizedPage.jsx';
import SignupPage from './caller/signup/SignupPage.jsx';
import ProfilePage from './caller/profile/ProfilePage.jsx';
import AdminLoginPage from './admin/login/AdminLoginPage.jsx';

// Page routes: which component shows for which URL, and which role may open it.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route
        path="/profile"
        element={
          <RequireRole allowedRoles={['caller']}>
            <ProfilePage />
          </RequireRole>
        }
      />
    </Routes>
  );
}
