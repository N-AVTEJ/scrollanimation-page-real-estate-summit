import React from 'react';

export const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'firm', label: 'The Firm', href: '#the-firm' },
  { id: 'homes', label: 'Skyline Homes', href: '#skyline-homes' },
  { id: 'contact', label: 'Talk To Us', href: '#talk-to-us' },
] as const;

export type NavItemId = (typeof NAV_ITEMS)[number]['id'];

export const LANGUAGES = ['Eng', 'Fra', 'Zho'] as const;
export type LanguageCode = (typeof LANGUAGES)[number];

interface NavBarProps {
  navRef: React.RefObject<HTMLElement | null>;
  activeNav: NavItemId;
  language: LanguageCode;
  onSelectNav: (id: NavItemId) => void;
  onCycleLanguage: () => void;
  onOpenEnquire: () => void;
}

export function NavBar({
  navRef,
  activeNav,
  language,
  onSelectNav,
  onCycleLanguage,
  onOpenEnquire,
}: NavBarProps) {
  return (
    <header ref={navRef} className="nav-bar" aria-label="Primary navigation">
      <a
        href="/"
        className="nav-wordmark"
        onClick={(e) => {
          e.preventDefault();
          onSelectNav('home');
        }}
      >
        HARBORLUX
      </a>

      <nav className="nav-pill-bar" aria-label="Main sections">
        {NAV_ITEMS.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`nav-pill-link${isActive ? ' is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectNav(item.id);
                if (item.id === 'contact') {
                  onOpenEnquire();
                }
              }}
            >
              {item.label}
            </a>
          );
        })}
      </nav>

      <div className="nav-right">
        <button
          type="button"
          className="nav-lang-btn"
          aria-label={`Change language, currently ${language}`}
          onClick={onCycleLanguage}
        >
          <svg
            className="nav-globe-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <ellipse cx="12" cy="12" rx="4.2" ry="9" />
          </svg>
          <span>{language}</span>
        </button>

        <button
          type="button"
          className="nav-enquire-btn"
          onClick={onOpenEnquire}
        >
          Enquire
        </button>
      </div>
    </header>
  );
}
