const navItems = [
  { label: 'Dashboard', href: '/' },
  { label: 'Product Posts', href: '/products' },
  { label: 'Import From Shopee', href: '/import' },
  { label: 'Target Shops', href: '/shops' },
  { label: 'Users & Roles', href: '/users' },
];

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">SM</div>
        <div>
          <strong>Shopee Mgmt</strong>
          <span>Admin Console</span>
        </div>
      </div>
      <nav className="nav-list" aria-label="Main navigation">
        {navItems.map((item) => (
          <a className={item.href === '/' ? 'nav-item active' : 'nav-item'} href={item.href} key={item.href}>
            <span className="nav-dot" />
            {item.label}
          </a>
        ))}
      </nav>
    </aside>
  );
}
