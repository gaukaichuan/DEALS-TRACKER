import './globals.css'
import Link from 'next/link'

export const metadata = {
  title: 'Deals Tracker CRM',
  description: 'Track your opportunities and deals',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 flex min-h-screen font-sans antialiased">
        {/* Modern Sidebar */}
        <aside className="w-64 bg-slate-950 text-slate-300 flex flex-col fixed h-full border-r border-slate-800 z-10">
          <div className="p-6 border-b border-slate-800">
            <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-3">
              <span className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-bold shadow-lg shadow-blue-900/50">DT</span>
              Deals Tracker
            </h1>
            <p className="text-xs text-slate-500 mt-1 ml-11">CRM System</p>
          </div>
          <nav className="flex-1 p-4 space-y-1">
            <NavItem href="/" icon="📊" label="Dashboard" />
            <NavItem href="/employees" icon="👥" label="Employees" />
            <NavItem href="/customers" icon="🏢" label="Customers" />
            <NavItem href="/deals" icon="💼" label="Deals" />
            <NavItem href="/insights" icon="📈" label="Insights" />
          </nav>

          {/* Admin Tools - visible on every page */}
          <div className="p-4 border-t border-slate-800 space-y-3">
            <AdminMenu />
            <div className="text-xs text-slate-600 text-center">
              © 2026 Deals Tracker
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 ml-64 p-8 overflow-y-auto min-h-screen">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </body>
    </html>
  )
}

function NavItem({ href, icon, label }: { href: string, icon: string, label: string }) {
  return (
    <Link 
      href={href} 
      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 hover:bg-slate-800 hover:text-white group"
    >
      <span className="text-lg group-hover:scale-110 transition-transform duration-200">{icon}</span>
      <span>{label}</span>
    </Link>
  )
}

// Inline Admin Menu (no separate file needed)
function AdminMenu() {
  return (
    <div className="space-y-2">
      <a 
        href="/api/seed" 
        onClick={(e) => {
          e.preventDefault();
          if (!confirm('This will add sample data to your CRM. Continue?')) return;
          fetch('/api/seed', { method: 'POST' })
            .then(() => setTimeout(() => window.location.reload(), 1200));
        }}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition"
      >
        ⚡ Load Sample Data
      </a>
      <a 
        href="/api/clear" 
        onClick={(e) => {
          e.preventDefault();
          if (!confirm('⚠️ WARNING: This will DELETE ALL data. This cannot be undone!\n\nAre you sure?')) return;
          if (!confirm('Really sure? All data will be permanently deleted!')) return;
          fetch('/api/clear', { method: 'POST' })
            .then(() => setTimeout(() => window.location.reload(), 1200));
        }}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition"
      >
        🗑️ Clear All Data
      </a>
    </div>
  );
}
