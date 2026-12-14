'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [stats, setStats] = useState({ totalDeals: 0, totalRevenue: 0, hotDeals: 0, customers: 0 });

  useEffect(() => {
    fetch('/api/deals').then(res => res.json()).then(deals => {
      const revenue = deals.reduce((sum: number, d: any) => sum + Number(d.estimatedRevenue), 0);
      const hot = deals.filter((d: any) => d.rating === 'HOT').length;
      setStats({ totalDeals: deals.length, totalRevenue: revenue, hotDeals: hot, customers: 0 }); // Simplified
    });
    fetch('/api/customers').then(res => res.json()).then(cust => {
      setStats(prev => ({ ...prev, customers: cust.length }));
    });
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Dashboard Overview</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard title="Total Deals" value={stats.totalDeals} color="bg-blue-500" />
        <StatCard title="Est. Revenue" value={`$${stats.totalRevenue.toLocaleString()}`} color="bg-green-500" />
        <StatCard title="Hot Opportunities" value={stats.hotDeals} color="bg-red-500" />
        <StatCard title="Total Customers" value={stats.customers} color="bg-purple-500" />
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="flex space-x-4">
          <Link href="/deals" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">+ New Deal</Link>
          <Link href="/customers" className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700">+ New Customer</Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, color }: { title: string, value: string | number, color: string }) {
  return (
    <div className={`${color} text-white p-6 rounded-lg shadow`}>
      <h3 className="text-sm font-medium opacity-80">{title}</h3>
      <p className="text-3xl font-bold mt-2">{value}</p>
    </div>
  );
}
