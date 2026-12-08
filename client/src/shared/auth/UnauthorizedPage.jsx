import { Link } from 'react-router';
import Card from '../components/Card.jsx';

// Shown when a logged-in user opens a page their role may not use.
export default function UnauthorizedPage() {
  return (
    <main className="page">
      <h1 className="page-title">Not allowed</h1>
      <Card>
        <p>Your account may not open this page.</p>
        <Link to="/">Go back to the start page</Link>
      </Card>
    </main>
  );
}
