'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [stats, setStats] = useState({ totalDeals: 0, totalRevenue: 0, hotDeals: 0, customers: 0 });
  const [showGuide, setShowGuide] = useState(false);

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
          <button 
            onClick={() => setShowGuide(true)} 
            className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition shadow-sm shadow-violet-200 flex items-center gap-2"
          >
            📘 Formulas
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Deals" value={stats.totalDeals.toString()} icon="💼" color="bg-blue-50 text-blue-600" border="border-blue-100" />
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

      {/* 📘 SIMPLIFIED FORMULA GUIDE MODAL */}
      {showGuide && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 p-5 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">📘 Calculation Formulas</h2>
              <button 
                onClick={() => setShowGuide(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              
              {/* Probability */}
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">🎯 Probability Methods</h3>
                <div className="space-y-2">
                  <FormulaRow method="By Rating" formula="HOT = 80%, WARM = 50%, COLD = 20%" />
                  <FormulaRow method="By Days to Close" formula="Overdue=100%, ≤15d=90%, ≤30d=60%, >30d=30%, None=10%" />
                  <FormulaRow method="By Deal Size" formula="≤RM10k=80%, ≤RM50k=60%, >RM50k=40%" />
                  <FormulaRow method="Smart Blended" formula="Base(Rating) + Quotation(+10) + Timing ± Size (clamped 5-95%)" />
                  <FormulaRow method="Manual" formula="User enters any value 0-100%" />
                </div>
              </section>

              {/* Revenue */}
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">💰 Revenue Calculations</h3>
                <div className="space-y-3">
                  <CalcBox 
                    label="Weighted Revenue (Per Deal)" 
                    formula="Estimated Revenue × (Probability ÷ 100)" 
                    example="RM 50,000 × 80% = RM 40,000" 
                  />
                  <CalcBox 
                    label="Total Pipeline" 
                    formula="Sum of all Estimated Revenues" 
                    example="RM 50,000 + RM 30,000 = RM 80,000" 
                  />
                  <CalcBox 
                    label="Weighted Forecast" 
                    formula="Sum of all Weighted Revenues" 
                    example="RM 40,000 + RM 15,000 = RM 55,000" 
                  />
                </div>
              </section>

              {/* Ratio */}
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">📊 Ratio Calculations</h3>
                <div className="space-y-3">
                  <CalcBox 
                    label="Weighted Ratio (Insights Page)" 
                    formula="(Total Weighted ÷ Total Unweighted) × 100" 
                    example="(RM 55,000 ÷ RM 80,000) × 100 = 68.75%" 
                  />
                  <CalcBox 
                    label="Average Probability" 
                    formula="Sum of Probabilities ÷ Number of Deals" 
                    example="(80 + 50 + 20) ÷ 3 = 50%" 
                  />
                </div>
              </section>

              {/* Duration */}
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">⏱️ Duration</h3>
                <CalcBox 
                  label="Project Duration" 
                  formula="Closed Date − Start Date (in days)" 
                  example="2024-03-15 − 2024-01-01 = 74 days (or 'Ongoing' if no close date)" 
                />
              </section>

            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white border-t border-slate-200 p-5 flex justify-end">
              <button 
                onClick={() => setShowGuide(false)}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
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

function FormulaRow({ method, formula }: { method: string; formula: string }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
      <div className="font-semibold text-slate-900 text-sm min-w-[120px]">{method}</div>
      <div className="font-mono text-xs text-slate-700">{formula}</div>
    </div>
  );
}

function CalcBox({ label, formula, example }: { label: string; formula: string; example: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="font-semibold text-slate-900 text-sm mb-2">{label}</div>
      <div className="font-mono text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded border border-slate-200 mb-2">
        {formula}
      </div>
      <div className="text-xs text-slate-500 font-mono">💡 {example}</div>
    </div>
  );
}
