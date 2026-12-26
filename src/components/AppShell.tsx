import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { Icon } from './Icon';
import { gameRegistry } from '../games/registry';
import { cx } from '../lib/cx';

const navigation = [
  { to: '/', label: 'Games', end: true },
  { to: '/research', label: 'Research', end: false },
  { to: '/about', label: 'About', end: false },
] as const;

function skipToMain(event: MouseEvent<HTMLAnchorElement>): void {
  const main = document.getElementById('main-content');
  if (main === null) {
    return;
  }

  event.preventDefault();
  main.focus();
  main.scrollIntoView?.({ block: 'start' });
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const chooseGame = () => {
    const choices = gameRegistry.filter((game) => location.pathname !== `/games/${game.id}`);
    const choice = choices[Math.floor(Math.random() * choices.length)];
    if (choice) navigate(`/games/${choice.id}`);
  };
  const previousPathname = useRef<string | null>(null);

  useEffect(() => {
    if (previousPathname.current === location.pathname) {
      return;
    }

    const firstVisit = previousPathname.current === null;
    previousPathname.current = location.pathname;
    setMenuOpen(false);
    const anchor = location.hash && document.getElementById(location.hash.slice(1));
    if (anchor) {
      anchor.focus({ preventScroll: true });
      anchor.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      return;
    }
    if (firstVisit) return;
    const main = document.getElementById('main-content');
    main?.focus({ preventScroll: true });
    document.querySelector('.site')?.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        toggle.current?.focus();
        setMenuOpen(false);
      }
    };

    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  return (
    <div className="site">
      <a className="skip-link" href="#main-content" onClick={skipToMain}>
        Skip to main content
      </a>

      <header className="site-header" data-nav-open={menuOpen ? 'true' : 'false'}>
        <div className="site-header__inner container">
          <Link className="brand" to="/" aria-label="Ethiopian Traditional Games — home">
            <BrandMark />
            <span className="brand__text">
              <span className="brand__name">Ethiopian Games</span>
            </span>
          </Link>

          <button
            type="button"
            className="nav-toggle"
            ref={toggle}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            data-testid="nav-toggle"
          >
            <span className="nav-toggle__icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>{menuOpen ? 'Close menu' : 'Menu'}</span>
          </button>

          <nav
            className="site-nav"
            id="primary-navigation"
            aria-label="Primary navigation"
            data-testid="primary-nav"
          >
            <ul>
              {navigation.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cx('site-nav__link', (isActive || (item.end && location.pathname.startsWith('/games/'))) && 'site-nav__link--active')
                    }
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon name={item.end ? 'grid' : item.to === '/research' ? 'book' : 'info'} size={17} />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <button type="button" className="shuffle" onClick={chooseGame} aria-label="Surprise me with a game">
            <Icon name="dice" /><span>Surprise me</span>
          </button>
        </div>
      </header>

      <main className="site-main container" id="main-content" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner container">
          <div className="site-footer__statement">
            <Link className="brand" to="/">
              <BrandMark />
              <span className="brand__name">Ethiopian Games</span>
            </Link>
          </div>
          <nav className="site-footer__nav" aria-label="Footer navigation">
            <Link to="/">Game catalog</Link>
            <Link to="/research">Research archive</Link>
            <Link to="/about">Accuracy policy</Link>
          </nav>
          <p className="site-footer__copyright">
            © {new Date().getFullYear()} Ethiopian Traditional Games Platform
          </p>
        </div>
      </footer>
    </div>
  );
}
