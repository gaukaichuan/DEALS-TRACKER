'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar() {
  const pathname = usePathname();

  const handleSeed = async () => {
    if (!confirm('This will add sample data to your CRM. Continue?')) return;
    try {
      await fetch('/api/seed', { method: 'POST' });
      await new Promise(r => setTimeout(r, 1200));
      window.location.reload();
    } catch (e) { alert('Failed to seed data'); }
  };

  const handleClear = async () => {
    if (!confirm('⚠️ WARNING: This will DELETE ALL data. This cannot be undone!\n\nAre you sure?')) return;
    if (!confirm('Really sure? All data will be permanently deleted!')) return;
    try {
      await fetch('/api/clear', { method: 'POST' });
      await new Promise(r => setTimeout(r, 1200));
      window.location.reload();
    } catch (e) { alert('Failed to clear data'); }
  };

  const navItems = [
    { href: '/', icon: '📊', label: 'Dashboard' },
    { href: '/employees', icon: '👥', label: 'Employees' },
    { href: '/customers', icon: '🏢', label: 'Customers' },
    { href: '/deals', icon: '💼', label: 'Deals' },
    { href: '/orders', icon: '📦', label: 'Orders' },
    { href: '/insights', icon: '📈', label: 'Insights' },
  ];

  return (
    <aside className="w-64 bg-slate-950 text-slate-300 flex flex-col fixed h-full border-r border-slate-800 z-10">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-3">
          <span className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-blue-900/50">DT</span>
          Deals Tracker
        </h1>
        <p className="text-xs text-slate-500 mt-1 ml-11">CRM System</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
              pathname === item.href ? 'bg-slate-800 text-white' : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <span className="text-lg group-hover:scale-110 transition-transform duration-200">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Admin Tools - Always visible at bottom */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        <button
          onClick={handleSeed}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition"
        >
          ⚡ Load Sample Data
        </button>
        <button
          onClick={handleClear}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition"
        >
          🗑️ Clear All Data
        </button>
        <div className="text-xs text-slate-600 text-center mt-3">
          © 2026 Deals Tracker
        </div>
      </div>
    </aside>
  );
}
