'use client';

import { clearSession } from '../lib/api';
import { useEffect, useState } from 'react';

export function TopNav({ onMenuClick }: Readonly<{ onMenuClick: () => void }>) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const enabled = localStorage.getItem('admin-theme') === 'dark';
    setDark(enabled);
    document.documentElement.dataset.theme = enabled ? 'dark' : 'light';
  }, []);
  function toggleTheme() {
    const enabled = !dark;
    setDark(enabled);
    localStorage.setItem('admin-theme', enabled ? 'dark' : 'light');
    document.documentElement.dataset.theme = enabled ? 'dark' : 'light';
  }
  return (
    <header className="top-nav">
      <div className="top-nav-left">
        <button className="menu-toggle" aria-label="Toggle navigation" onClick={onMenuClick}>
          <span /><span /><span />
        </button>
        <div className="breadcrumb"><span>Operations</span><b>/</b> Product Management</div>
      </div>
      <div className="top-nav-actions">
        <button className="icon-button notification-button" aria-label="Notifications">♢<span>3</span></button>
        <button className="icon-button" aria-label="Toggle theme" onClick={toggleTheme}>{dark ? '☀' : '☾'}</button>
        <div className="user-chip"><span className="user-avatar">AM</span><span>Admin</span><b>⌄</b></div>
        <button className="logout-button" onClick={() => { clearSession(); window.location.href = '/login'; }} title="Logout">
          ↪
        </button>
      </div>
    </header>
  );
}
