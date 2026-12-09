import { useNavigate } from 'react-router';
import Button from '../../shared/components/Button.jsx';
import { logout } from '../../shared/services/api.js';

// Caller's home page after signup or login. Only callers may open it (see App.jsx).
// Placeholder: the real dashboard is designed later. Log out is here for testing.
export default function DashboardPage() {
  const navigate = useNavigate();

  function handleLogout() {
    logout(); // forgets the saved session
    navigate('/'); // back to the start page
  }

  return (
    <main className="page">
      <h1 className="page-title">Dashboard</h1>
      <Button variant="secondary" onClick={handleLogout}>Log out</Button>
    </main>
  );
}
