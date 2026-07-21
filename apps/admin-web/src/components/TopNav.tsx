export function TopNav() {
  return (
    <header className="top-nav">
      <div className="breadcrumb">Dashboard / Product Operations</div>
      <div className="top-nav-actions">
        <button className="icon-button" aria-label="Open command palette">
          K
        </button>
        <button className="icon-button" aria-label="Toggle theme">
          ◐
        </button>
        <div className="user-chip">Admin</div>
      </div>
    </header>
  );
}
