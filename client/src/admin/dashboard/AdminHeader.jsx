import { Search } from 'lucide-react';

// Title + subtitle on the left, search box on the right. Used by every admin page.
// searchLabel: the box's hint text (the Hospitals page searches names only).
export default function AdminHeader({ title, subtitle, search, onSearch, searchLabel = 'Search name or phone' }) {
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
          placeholder={searchLabel}
          aria-label={searchLabel}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </label>
    </header>
  );
}
