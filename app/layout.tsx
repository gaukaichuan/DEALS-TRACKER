import './globals.css'
import Sidebar from './components/Sidebar'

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
        <Sidebar />
        <main className="flex-1 ml-64 p-8 overflow-y-auto min-h-screen">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </body>
    </html>
  )
}
