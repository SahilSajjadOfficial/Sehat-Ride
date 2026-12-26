import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Funnel } from 'lucide-react';
import { unitCounts } from './hospitalRules.js';

// The "Has Burn Centre" filter chip on the Hospitals page, with its own drop-down menu.
// (A plain <select> can't be styled: the browser draws its list.)
// It behaves like a list of radio buttons: one choice at a time, "Any unit" = no filter.
// Keyboard: ↑ ↓ Home End move, Enter/Space choose, Esc closes and goes back to the chip.
//
// hospitals: the full list (to know the units and their counts)
// value:     the chosen unit name, or '' for any unit
// onChange(name): called with the new choice
export default function UnitFilter({ hospitals, value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const chipRef = useRef(null);
  const menuRef = useRef(null);

  const choices = [{ name: '', count: null }, ...unitCounts(hospitals)];

  // While open: a click anywhere outside closes the menu, and the chosen item gets keyboard focus.
  useEffect(() => {
    if (!open) return undefined;
    menuRef.current.querySelector('[aria-checked="true"]')?.focus();
    const closeIfOutside = (event) => {
      if (!wrapperRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', closeIfOutside);
    return () => document.removeEventListener('mousedown', closeIfOutside);
  }, [open]);

  function choose(name) {
    onChange(name);
    setOpen(false);
    chipRef.current.focus();
  }

  // Arrow keys move between items; Esc closes; Tab leaves (and closes).
  function handleMenuKeys(event) {
    const items = [...menuRef.current.querySelectorAll('[role="menuitemradio"]')];
    const index = items.indexOf(document.activeElement);
    const moves = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      items[moves[event.key]].focus();
    } else if (event.key === 'Escape') {
      setOpen(false);
      chipRef.current.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div className="unit-filter" ref={wrapperRef}>
      <button
        ref={chipRef}
        type="button"
        className={value ? 'hospital-chip is-on' : 'hospital-chip'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <Funnel aria-hidden="true" />
        {value ? `Has ${value}` : 'Filter by unit'}
        <ChevronDown className="unit-filter-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="unit-filter-menu" role="menu" aria-label="Filter by unit" ref={menuRef} onKeyDown={handleMenuKeys}>
          <p className="unit-filter-heading" aria-hidden="true">Show hospitals with</p>
          {choices.map(({ name, count }) => (
            <button
              key={name || 'any'}
              type="button"
              role="menuitemradio"
              aria-checked={value === name}
              tabIndex={-1}
              className="unit-filter-item"
              onClick={() => choose(name)}
            >
              <span className="unit-filter-check" aria-hidden="true">{value === name && <Check />}</span>
              <span className="unit-filter-name">{name || 'Any unit'}</span>
              {count !== null && (
                <span className="unit-filter-count" aria-label={`${count} hospitals`}>{count}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
