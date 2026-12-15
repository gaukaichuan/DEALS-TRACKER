'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [deals, setDeals] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalDeals: 0, totalRevenue: 0, hotDeals: 0, customers: 0 });
  const [showGuide, setShowGuide] = useState(false);
  const [lowHangingFruit, setLowHangingFruit] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/deals').then(res => res.json()).then((data) => {
      const d = Array.isArray(data) ? data : [];
      setDeals(d);
      const revenue = d.reduce((sum: number, x: any) => sum + Number(x.estimatedRevenue || 0), 0);
      const hot = d.filter((x: any) => x.rating === 'HOT').length;
      setStats(prev => ({ ...prev, totalDeals: d.length, totalRevenue: revenue, hotDeals: hot }));

      // 🎯 LOW HANGING FRUIT LOGIC
      // HOT rating + Quotation Sent + Probability > 80% + Still Open (no closed date)
      const lhf = d.filter((x: any) => 
        x.rating === 'HOT' && 
        x.quotationSent === true && 
        Number(x.probability || 0) > 80 && 
        !x.projectClosedDate
      );
      setLowHangingFruit(lhf);
    }).catch(console.error);

    fetch('/api/customers').then(res => res.json()).then(cust => {
      setStats(prev => ({ ...prev, customers: Array.isArray(cust) ? cust.length : 0 }));
    }).catch(console.error);
  }, []);

  const lhfTotal = lowHangingFruit.reduce((sum, d) => sum + Number(d.estimatedRevenue || 0), 0);
  const fmt = (n: number) => 'RM ' + Math.round(n).toLocaleString();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const isEmpty = deals.length === 0 && stats.customers === 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{greeting} 👋</h1>
          <p className="text-slate-500 mt-1">Here is what is happening with your business today.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/customers" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition shadow-sm">+ New Customer</Link>
          <Link href="/deals" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm shadow-blue-200">+ New Deal</Link>
          <button onClick={() => setShowGuide(true)} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition shadow-sm shadow-violet-200 flex items-center gap-2">📘 Formulas</button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Deals" value={stats.totalDeals.toString()} sub={`${deals.filter(d => !d.projectClosedDate).length} open`} icon="💼" color="bg-blue-50 text-blue-600" border="border-blue-100" />
        <StatCard title="Est. Revenue" value={fmt(stats.totalRevenue)} sub="Unweighted" icon="📊" color="bg-slate-100 text-slate-600" border="border-slate-200" />
        <StatCard title="Hot Opportunities" value={stats.hotDeals.toString()} sub="HOT rated deals" icon="🔥" color="bg-rose-50 text-rose-600" border="border-rose-100" />
        <StatCard title="Total Customers" value={stats.customers.toString()} sub="Active clients" icon="🏢" color="bg-violet-50 text-violet-600" border="border-violet-100" />
      </div>

      {/* 🎯 LOW HANGING FRUIT WIDGET */}
      {lowHangingFruit.length > 0 && (
        <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
          <div className="bg-emerald-50/50 border-b border-emerald-100 p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-xl font-bold text-emerald-900 flex items-center gap-2">
                  🎯 Ready to Close <span className="text-sm font-normal text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Low Hanging Fruit</span>
                </h3>
                <p className="text-sm text-emerald-700 mt-1">
                  Deals with <strong>HOT</strong> rating, <strong>Quotation Sent</strong>, and <strong>&gt;80% Probability</strong>.
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Total Potential</p>
                <p className="text-3xl font-bold text-emerald-900">{fmt(lhfTotal)}</p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {lowHangingFruit.map((deal) => (
              <div key={deal.id} className="p-5 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-sm">
                    {(deal.customer?.companyName || 'U').substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{deal.customer?.companyName || 'Unknown Customer'}</h4>
                    <p className="text-xs text-slate-500">
                      {deal.description ? deal.description.substring(0, 50) + (deal.description.length > 50 ? '...' : '') : 'No description'} 
                      {deal.openDate && ` • Opened ${new Date(deal.openDate).toLocaleDateString()}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="text-right">
                    <p className="text-lg font-bold text-slate-900">{fmt(Number(deal.estimatedRevenue || 0))}</p>
                    <div className="flex items-center justify-end gap-2 mt-1">
                      <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${deal.probability}%` }}></div>
                      </div>
                      <span className="text-xs font-bold text-emerald-700">{deal.probability}%</span>
                    </div>
                  </div>
                  <Link 
                    href="/deals" 
                    className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 hover:border-slate-400 transition shadow-sm"
                  >
                    View Deal →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center">
            <span className="text-xs text-slate-500">Showing {lowHangingFruit.length} high-probability deal{lowHangingFruit.length !== 1 ? 's' : ''}</span>
            <Link href="/deals" className="text-xs font-semibold text-blue-600 hover:text-blue-700">View all deals →</Link>
          </div>
        </div>
      )}

      {isEmpty && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">🚀</div>
          <h2 className="text-lg font-semibold text-slate-900 mb-2">Ready to grow your business?</h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto">Start by adding your first customer or logging a new deal opportunity using the buttons above.</p>
        </div>
      )}

      {/* Formulas Modal */}
      {showGuide && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-5 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-900">📘 Calculation Formulas</h2>
              <button onClick={() => setShowGuide(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600">✕</button>
            </div>
            <div className="p-6 space-y-6">
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">🎯 Probability Methods</h3>
                <div className="space-y-2">
                  <FormulaRow method="By Rating" formula="HOT=80%, WARM=50%, COLD=20%" />
                  <FormulaRow method="By Days to Close" formula="Overdue=100%, ≤15d=90%, ≤30d=60%, >30d=30%, None=10%" />
                  <FormulaRow method="By Deal Size" formula="≤RM10k=80%, ≤RM50k=60%, >RM50k=40%" />
                  <FormulaRow method="Smart Blended" formula="Base(Rating) + Quotation(+10) + Timing ± Size (clamped 5-95%)" />
                  <FormulaRow method="Manual" formula="User enters any value 0-100%" />
                </div>
              </section>
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">💰 Revenue & Ratio</h3>
                <div className="space-y-3">
                  <CalcBox label="Weighted Revenue" formula="Estimated Revenue × (Probability ÷ 100)" example="RM 50,000 × 80% = RM 40,000" />
                  <CalcBox label="Weighted Forecast" formula="Sum of all Weighted Revenues (open deals)" example="RM 40,000 + RM 15,000 = RM 55,000" />
                  <CalcBox label="Weighted Ratio" formula="(Total Weighted ÷ Total Unweighted) × 100" example="(RM 55,000 ÷ RM 80,000) × 100 = 68.75%" />
                  <CalcBox label="Avg Probability" formula="Sum of Probabilities ÷ Number of Deals" example="(80 + 50 + 20) ÷ 3 = 50%" />
                </div>
              </section>
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">⏱️ Duration</h3>
                <CalcBox label="Project Duration" formula="Closed Date − Start Date (days)" example="2024-03-15 − 2024-01-01 = 74 days (or 'Ongoing' if no close date)" />
              </section>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-slate-200 p-5 flex justify-end">
              <button onClick={() => setShowGuide(false)} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, sub, icon, color, border }: { title: string, value: string, sub: string, icon: string, color: string, border: string }) {
  return (
    <div className={`bg-white rounded-xl border ${border} p-6 shadow-sm hover:shadow-md transition-all duration-200 group`}>
      <div className="flex items-center justify-between mb-4">
        <span className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center text-xl group-hover:scale-110 transition-transform`}>{icon}</span>
      </div>
      <h3 className="text-sm font-medium text-slate-500">{title}</h3>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
      <p className="text-xs text-slate-400 mt-1">{sub}</p>
    </div>
  );
}

function FormulaRow({ method, formula }: { method: string; formula: string }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
      <div className="font-semibold text-slate-900 text-sm min-w-[110px]">{method}</div>
      <div className="font-mono text-xs text-slate-700">{formula}</div>
    </div>
  );
}

function CalcBox({ label, formula, example }: { label: string; formula: string; example: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="font-semibold text-slate-900 text-sm mb-2">{label}</div>
      <div className="font-mono text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded border border-slate-200 mb-2">{formula}</div>
      <div className="text-xs text-slate-500 font-mono">💡 {example}</div>
    </div>
  );
}
