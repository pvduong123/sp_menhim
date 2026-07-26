'use client';

import { usePathname } from 'next/navigation';

const navItems = [
  { label: 'Dashboard', href: '/', icon: 'grid' },
  { label: 'Product Posts', href: '/products', icon: 'box' },
  { label: 'Import From Shopee', href: '/import', icon: 'download' },
  { label: 'Target Shops', href: '/shops', icon: 'store' },
  { label: 'Users & Roles', href: '/users', icon: 'users' },
];

function NavIcon({ name }: Readonly<{ name: string }>) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    box: <><path d="m21 8-9-5-9 5 9 5 9-5Z" /><path d="m3 8 9 5 9-5M3 8v8l9 5 9-5V8M12 13v8" /></>,
    download: <><path d="M12 3v12m0 0 5-5m-5 5-5-5" /><path d="M5 21h14" /></>,
    store: <><path d="M4 10v11h16V10M3 10l2-7h14l2 7" /><path d="M3 10a3 3 0 0 0 5 2 3 3 0 0 0 4 0 3 3 0 0 0 4 0 3 3 0 0 0 5-2M9 21v-6h6v6" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  };
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

export function Sidebar({ onNavigate }: Readonly<{ onNavigate?: () => void }>) {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">S</div>
        <div className="brand-copy">
          <strong>Shopee Admin</strong>
          <span>Management Console</span>
        </div>
      </div>
      <div className="sidebar-profile">
        <div className="profile-avatar">AM</div>
        <div className="brand-copy"><span>Welcome,</span><strong>Admin Manager</strong></div>
      </div>
      <p className="nav-section-label">General</p>
      <nav className="nav-list" aria-label="Main navigation">
        {navItems.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <a className={`nav-item${active ? ' active' : ''}`} href={item.href} key={item.href} onClick={onNavigate} title={item.label}>
              <NavIcon name={item.icon} />
              <span className="nav-label">{item.label}</span>
              <span className="nav-chevron">›</span>
            </a>
          );
        })}
      </nav>
      <div className="sidebar-footer">
        <button aria-label="Settings">⚙</button><button aria-label="Full screen">⛶</button><button aria-label="Lock">◉</button>
      </div>
    </aside>
  );
}
