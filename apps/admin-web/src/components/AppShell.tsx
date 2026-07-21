import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-shell">
        <TopNav />
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
