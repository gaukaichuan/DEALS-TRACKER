'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [stats, setStats] = useState({ totalDeals: 0, totalRevenue: 0, hotDeals: 0, customers: 0 });

  useEffect(() => {
    fetch('/api/deals').then(res => res.json()).then(deals => {
      const revenue = deals.reduce((sum: number, d: any) => sum + Number(d.estimatedRevenue), 0);
      const hot = deals.filter((d: any) => d.rating === 'HOT').length;
      setStats(prev => ({ ...prev, totalDeals: deals.length, totalRevenue: revenue, hotDeals: hot }));
    });
    fetch('/api/customers').then(res => res.json()).then(cust => {
      setStats(prev => ({ ...prev, customers: cust.length }));
    });
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-slate-500 mt-1">Welcome back! Here is what is happening with your business today.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/customers" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition shadow-sm">
            + New Customer
          </Link>
          <Link href="/deals" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm shadow-blue-200">
            + New Deal
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Deals" value={stats.totalDeals.toString()} icon="💼" color="bg-blue-50 text-blue-600" border="border-blue-100" />
        {/* 👇 CURRENCY CHANGED TO RM */}
        <StatCard title="Est. Revenue" value={`RM ${stats.totalRevenue.toLocaleString()}`} icon="💰" color="bg-emerald-50 text-emerald-600" border="border-emerald-100" />
        <StatCard title="Hot Opportunities" value={stats.hotDeals.toString()} icon="🔥" color="bg-rose-50 text-rose-600" border="border-rose-100" />
        <StatCard title="Total Customers" value={stats.customers.toString()} icon="🏢" color="bg-violet-50 text-violet-600" border="border-violet-100" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">🚀</div>
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Ready to grow your business?</h2>
        <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
          Start by adding your first customer or logging a new deal opportunity using the buttons above.
        </p>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color, border }: { title: string, value: string, icon: string, color: string, border: string }) {
  return (
    <div className={`bg-white rounded-xl border ${border} p-6 shadow-sm hover:shadow-md transition-all duration-200 group`}>
      <div className="flex items-center justify-between mb-4">
        <span className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center text-xl group-hover:scale-110 transition-transform`}>{icon}</span>
      </div>
      <h3 className="text-sm font-medium text-slate-500">{title}</h3>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}
