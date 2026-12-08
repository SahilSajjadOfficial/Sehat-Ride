import { Navigate, Route, Routes } from 'react-router';
import LoginPage from './shared/auth/LoginPage.jsx';
import SignupPage from './caller/signup/SignupPage.jsx';

// Page routes: which component shows for which URL.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
    </Routes>
  );
}
