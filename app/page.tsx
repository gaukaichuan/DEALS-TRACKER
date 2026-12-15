'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [error, setError] = useState('');

  const loadData = () => {
    Promise.all([
      fetch('/api/deals').then(res => res.json()),
      fetch('/api/customers').then(res => res.json())
    ]).then(([d, c]) => {
      setDeals(Array.isArray(d) ? d : []);
      setCustomers(Array.isArray(c) ? c : []);
      setLoading(false);
    }).catch(err => {
      console.error('Load error:', err);
      setError('Failed to load data');
      setLoading(false);
    });
  };

  useEffect(() => { loadData(); }, []);

  const handleSeed = async () => {
    if (!confirm('This will add sample data to your CRM. Continue?')) return;
    setSeeding(true);
    setError('');
    
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to seed');
      }
      
      console.log('✅ Seed response:', data);
      await new Promise(r => setTimeout(r, 1500));
      loadData();
    } catch (err: any) {
      console.error('❌ Seed error:', err);
      setError('Failed to add sample data: ' + err.message);
    }
    
    setSeeding(false);
  };

  const handleClear = async () => {
    if (!confirm('⚠️ WARNING: This will DELETE ALL data from your CRM (customers, employees, and deals). This cannot be undone!\n\nAre you sure you want to continue?')) return;
    if (!confirm('Really sure? All your data will be permanently deleted!')) return;
    
    setClearing(true);
    setError('');
    
    try {
      const res = await fetch('/api/clear', { method: 'POST' });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to clear');
      }
      
      console.log('✅ Clear response:', data);
      await new Promise(r => setTimeout(r, 1500));
      loadData();
    } catch (err: any) {
      console.error('❌ Clear error:', err);
      setError('Failed to clear data: ' + err.message);
    }
    
    setClearing(false);
  };

  const openDeals = deals.filter(d => !d.projectClosedDate);
  const totalRev = deals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  const hotDeals = openDeals.filter(d => d.rating === 'HOT').length;
  
  const lhf = openDeals.filter(d => d.rating === 'HOT' && d.quotationSent && Number(d.probability) > 80);
  const lhfTotal = lhf.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  const fmt = (n: number) => 'RM ' + Math.round(n).toLocaleString();

  const isEmpty = deals.length === 0 && customers.length === 0;

  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h1>
            <p className="text-slate-500 mt-1">Welcome back! Here is your business at a glance.</p>
          </div>
          <div className="flex gap-3">
            <Link href="/customers" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition shadow-sm">+ Customer</Link>
            <Link href="/deals" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm shadow-blue-200">+ Deal</Link>
            <button onClick={() => setShowGuide(true)} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition shadow-sm shadow-violet-200">📘 Formulas</button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            <strong>Error:</strong> {error}
          </div>
        )}

        {isEmpty ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-12 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl animate-bounce">🚀</div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Your CRM is ready for liftoff!</h2>
            <p className="text-slate-500 max-w-lg mx-auto mb-8">
              Start building your pipeline by adding your first customer, or use the button below to instantly load sample data.
            </p>
            
            <button 
              onClick={handleSeed} 
              disabled={seeding}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-violet-600 text-white rounded-xl text-base font-bold hover:shadow-lg hover:scale-105 transition-all duration-200 disabled:opacity-50 flex items-center gap-2 mx-auto"
            >
              {seeding ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Loading...
                </>
              ) : (
                <>⚡ Load Sample Data</>
              )}
            </button>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              <StepCard num="1" title="Add Customers" desc="Build your client database with custom fields." />
              <StepCard num="2" title="Create Deals" desc="Track opportunities with smart probability." />
              <StepCard num="3" title="View Insights" desc="Forecast revenue and analyze your pipeline." />
            </div>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">🔧 Data Management</h3>
              <div className="flex flex-wrap gap-3">
                <button 
                  onClick={handleSeed}
                  disabled={seeding}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-violet-600 text-white rounded-lg text-sm font-semibold hover:shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {seeding ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Adding...
                    </>
                  ) : (
                    <>⚡ Add Sample Data</>
                  )}
                </button>
                
                <button 
                  onClick={handleClear}
                  disabled={clearing}
                  className="px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-lg text-sm font-semibold hover:shadow-md transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {clearing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Clearing...
                    </>
                  ) : (
                    <>🗑️ Clear All Data</>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-3">
                💡 <strong>Add Sample Data:</strong> Instantly populate your CRM with realistic test data.<br/>
                ⚠️ <strong>Clear All Data:</strong> Permanently delete all customers, employees, and deals.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard title="Total Deals" value={deals.length.toString()} sub={`${openDeals.length} active`} icon="💼" color="bg-blue-50 text-blue-600" />
              <StatCard title="Est. Revenue" value={fmt(totalRev)} sub="Unweighted total" icon="💰" color="bg-emerald-50 text-emerald-600" />
              <StatCard title="Hot Deals" value={hotDeals.toString()} sub="High priority" icon="🔥" color="bg-rose-50 text-rose-600" />
              <StatCard title="Customers" value={customers.length.toString()} sub="Active accounts" icon="🏢" color="bg-violet-50 text-violet-600" />
            </div>

            {lhf.length > 0 && (
              <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
                <div className="bg-emerald-50/50 border-b border-emerald-100 p-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-xl font-bold text-emerald-900 flex items-center gap-2">
                        🎯 Ready to Close <span className="text-xs font-normal text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Low Hanging Fruit</span>
                      </h3>
                      <p className="text-sm text-emerald-700 mt-1">HOT deals with Quotation Sent &amp; &gt;80% Probability.</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-emerald-600 uppercase">Potential</p>
                      <p className="text-2xl font-bold text-emerald-900">{fmt(lhfTotal)}</p>
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {lhf.map(deal => (
                    <div key={deal.id} className="p-4 flex justify-between items-center hover:bg-slate-50 transition">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-sm">
                          {(deal.customer?.companyName || 'U').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-900">{deal.customer?.companyName}</h4>
                          <p className="text-xs text-slate-500">{deal.description || 'No description'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="font-bold text-slate-900">{fmt(Number(deal.estimatedRevenue))}</p>
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-12 bg-slate-200 rounded-full h-1.5"><div className="bg-emerald-500 h-1.5 rounded-full" style={{width: `${deal.probability}%`}}></div></div>
                            <span className="text-xs font-bold text-emerald-700">{deal.probability}%</span>
                          </div>
                        </div>
                        <Link href="/deals" className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-100">View →</Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {lhf.length === 0 && (
              <div className="bg-gradient-to-r from-blue-500 to-violet-600 rounded-2xl p-8 text-white shadow-lg">
                <h3 className="text-xl font-bold mb-2">No "Low Hanging Fruit" right now.</h3>
                <p className="text-blue-100 mb-6">Focus on moving your WARM deals to HOT by sending quotations!</p>
                <Link href="/deals" className="inline-block px-6 py-2 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition">Go to Deals →</Link>
              </div>
            )}
          </>
        )}
      </div>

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
                </div>
              </section>
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">💰 Revenue & Ratio</h3>
                <div className="space-y-3">
                  <CalcBox label="Weighted Revenue" formula="Estimated Revenue × (Probability ÷ 100)" example="RM 50,000 × 80% = RM 40,000" />
                  <CalcBox label="Weighted Forecast" formula="Sum of all Weighted Revenues (open deals)" example="RM 40,000 + RM 15,000 = RM 55,000" />
                </div>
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

function StatCard({ title, value, sub, icon, color }: any) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all duration-200 group">
      <div className="flex items-center justify-between mb-4">
        <span className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center text-xl group-hover:scale-110 transition-transform`}>{icon}</span>
      </div>
      <h3 className="text-sm font-medium text-slate-500">{title}</h3>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
      <p className="text-xs text-slate-400 mt-1">{sub}</p>
    </div>
  );
}

function StepCard({ num, title, desc }: any) {
  return (
    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex gap-4 items-start">
      <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">{num}</div>
      <div>
        <h4 className="font-semibold text-slate-900 text-sm">{title}</h4>
        <p className="text-xs text-slate-500 mt-1">{desc}</p>
      </div>
    </div>
  );
}

function FormulaRow({ method, formula }: any) {
  return (
    <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
      <div className="font-semibold text-slate-900 text-sm min-w-[110px]">{method}</div>
      <div className="font-mono text-xs text-slate-700">{formula}</div>
    </div>
  );
}

function CalcBox({ label, formula, example }: any) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="font-semibold text-slate-900 text-sm mb-2">{label}</div>
      <div className="font-mono text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded border border-slate-200 mb-2">{formula}</div>
      <div className="text-xs text-slate-500 font-mono">💡 {example}</div>
    </div>
  );
}
