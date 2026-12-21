import { Search } from 'lucide-react';

// Title + subtitle on the left, "Search name or phone" box on the right. Used by every admin page.
export default function AdminHeader({ title, subtitle, search, onSearch }) {
  return (
    <header className="admin-header">
      <div>
        <h1 className="admin-title">{title}</h1>
        <p className="admin-subtitle">{subtitle}</p>
      </div>
      <label className="admin-search">
        <Search aria-hidden="true" />
        <input
          type="search"
          placeholder="Search name or phone"
          aria-label="Search name or phone"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </label>
    </header>
  );
}
