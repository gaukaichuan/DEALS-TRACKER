import './globals.css'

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
      <body className="bg-gray-50 text-gray-900">
        {children}
      </body>
    </html>
  )
}
