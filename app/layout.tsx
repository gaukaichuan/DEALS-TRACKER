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
      <body className="bg-gray-100 text-gray-900 flex min-h-screen">
        {/* Sidebar */}
        <aside className="w-64 bg-slate-900 text-white p-6 flex flex-col fixed h-full">
          <h1 className="text-2xl font-bold mb-8 text-blue-400">🚀 CRM Tracker</h1>
          <nav className="flex flex-col space-y-4">
            <Link href="/" className="flex items-center space-x-3 p-2 rounded hover:bg-slate-800 transition">
              <span>📊</span><span>Dashboard</span>
            </Link>
            <Link href="/employees" className="flex items-center space-x-3 p-2 rounded hover:bg-slate-800 transition">
              <span>👥</span><span>Employees</span>
            </Link>
            <Link href="/customers" className="flex items-center space-x-3 p-2 rounded hover:bg-slate-800 transition">
              <span>🏢</span><span>Customers</span>
            </Link>
            <Link href="/deals" className="flex items-center space-x-3 p-2 rounded hover:bg-slate-800 transition">
              <span>💼</span><span>Deals / Opportunities</span>
            </Link>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 ml-64 p-8 overflow-y-auto">
          {children}
        </main>
      </body>
    </html>
  )
}
