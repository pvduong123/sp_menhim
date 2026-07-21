const navItems = [
  'Dashboard',
  'Product Posts',
  'Import From Shopee',
  'Image Presets',
  'Publish Jobs',
  'Target Shop',
  'Users & Roles',
  'System Settings',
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
          <a className={item === 'Dashboard' ? 'nav-item active' : 'nav-item'} href="#" key={item}>
            <span className="nav-dot" />
            {item}
          </a>
        ))}
      </nav>
    </aside>
  );
}
