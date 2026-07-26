'use client';

import { useState } from 'react';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}${sidebarOpen ? ' sidebar-open' : ''}`}>
      <Sidebar onNavigate={() => setSidebarOpen(false)} />
      <button
        className="sidebar-backdrop"
        type="button"
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
      />
      <div className="main-shell">
        <TopNav
          onMenuClick={() => {
            if (window.innerWidth < 960) setSidebarOpen((open) => !open);
            else setSidebarCollapsed((collapsed) => !collapsed);
          }}
        />
        <main className="main-content">{children}</main>
        <footer className="app-footer">
          <span>Shopee Management</span>
          <span>Gentelella admin experience</span>
        </footer>
      </div>
    </div>
  );
}
