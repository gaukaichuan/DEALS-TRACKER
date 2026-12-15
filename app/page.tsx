'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [recalcing, setRecalcing] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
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
    setSeeding(true); setError('');
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to seed');
      await new Promise(r => setTimeout(r, 1500));
      loadData();
    } catch (err: any) { setError('Failed to add sample data: ' + err.message); }
    setSeeding(false);
  };

  const handleClear = async () => {
    if (!confirm('⚠️ WARNING: This will DELETE ALL data. This cannot be undone!\n\nAre you sure?')) return;
    if (!confirm('Really sure? All data will be permanently deleted!')) return;
    setClearing(true); setError('');
    try {
      const res = await fetch('/api/clear', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to clear');
      await new Promise(r => setTimeout(r, 1500));
      loadData();
    } catch (err: any) { setError('Failed to clear data: ' + err.message); }
    setClearing(false);
  };

  const handleRecalc = async () => {
    if (!confirm('Recalculate probability for ALL deals based on their current Sales Stage?')) return;
    setRecalcing(true); setError('');
    try {
      const res = await fetch('/api/settings/apply', { method: 'POST' });
      const r = await res.json();
      if (r.success) { alert(`✅ Done! Updated ${r.updated} of ${r.total} deals.`); loadData(); }
      else throw new Error(r.error || 'Failed');
    } catch (err: any) { setError('Failed to recalculate: ' + err.message); }
    setRecalcing(false);
  };

  // Derived Stats (Updated for Stage-Based Model)
  const openDeals = deals.filter(d => !d.projectClosedDate);
  const totalRev = deals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  
  // Replaced "Hot Deals" with "In Negotiation" (Stage: NEGOTIATION)
  const negotiationDeals = openDeals.filter(d => d.stage === 'NEGOTIATION').length;
  
  // Low Hanging Fruit: Deals in Negotiation stage with Quotation Sent
  const lhf = openDeals.filter(d => d.stage === 'NEGOTIATION' && d.quotationSent);
  const lhfTotal = lhf.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  
  const fmt = (n: number) => 'RM ' + Math.round(n).toLocaleString();
  const isEmpty = deals.length === 0 && customers.length === 0;

  if (loading) return (<div className="flex items-center justify-center h-screen bg-slate-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>);

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h1>
            <p className="text-slate-500 mt-1">Welcome back! Here is your business at a glance.</p>
          </div>
          <div className="flex gap-3 items-center">
            <Link href="/customers" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition shadow-sm">+ Customer</Link>
            <Link href="/deals" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm shadow-blue-200">+ Deal</Link>
            <button onClick={() => setShowGuide(true)} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition shadow-sm shadow-violet-200">📘 Formulas</button>
            
            <div className="relative">
              <button 
                onClick={() => setShowMenu(!showMenu)} 
                className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition shadow-sm text-xl"
                title="More Options"
              >⋮</button>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)}></div>
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-20 overflow-hidden">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Admin Tools</p>
                    </div>
                    <button onClick={() => { handleRecalc(); setShowMenu(false); }} disabled={recalcing}
                      className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-50">
                      {recalcing ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-slate-600"></div> : '🔄'}
                      {recalcing ? 'Recalculating...' : 'Recalculate Probability'}
                    </button>
                    <button onClick={() => { handleSeed(); setShowMenu(false); }} disabled={seeding}
                      className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-50">
                      {seeding ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-slate-600"></div> : '⚡'}
                      {seeding ? 'Loading...' : 'Load Sample Data'}
                    </button>
                    <button onClick={() => { handleClear(); setShowMenu(false); }} disabled={clearing}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 disabled:opacity-50">
                      {clearing ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-600"></div> : '🗑️'}
                      {clearing ? 'Clearing...' : 'Clear All Data'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {error && (<div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm"><strong>Error:</strong> {error}</div>)}

        {isEmpty ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-12 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl animate-bounce">🚀</div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">Your CRM is ready for liftoff!</h2>
            <p className="text-slate-500 max-w-lg mx-auto mb-8">
              Start building your pipeline by adding your first customer, or use the menu above to explore.
              <br/>
              <button onClick={handleSeed} disabled={seeding} className="text-blue-600 hover:underline font-medium mt-2 disabled:opacity-50">
                {seeding ? 'Loading sample data...' : 'Or click here to load sample data →'}
              </button>
            </p>
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left max-w-4xl mx-auto">
              <StepCard num="1" title="Add Customers" desc="Build your client database." />
              <StepCard num="2" title="Create Deals" desc="Track opportunities through sales stages." />
              <StepCard num="3" title="View Insights" desc="Forecast revenue and analyze your pipeline." />
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard title="Total Deals" value={deals.length.toString()} sub={`${openDeals.length} active`} icon="💼" color="bg-blue-50 text-blue-600" />
              <StatCard title="Est. Revenue" value={fmt(totalRev)} sub="Unweighted total" icon="💰" color="bg-emerald-50 text-emerald-600" />
              <StatCard title="In Negotiation" value={negotiationDeals.toString()} sub="High priority deals" icon="🤝" color="bg-violet-50 text-violet-600" />
              <StatCard title="Customers" value={customers.length.toString()} sub="Active accounts" icon="🏢" color="bg-rose-50 text-rose-600" />
            </div>
            
            {lhf.length > 0 ? (
              <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
                <div className="bg-emerald-50/50 border-b border-emerald-100 p-6">
                  <div className="flex justify-between items-center">
                    <div><h3 className="text-xl font-bold text-emerald-900 flex items-center gap-2">🎯 Ready to Close <span className="text-xs font-normal text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Low Hanging Fruit</span></h3><p className="text-sm text-emerald-700 mt-1">Deals in Negotiation stage with Quotation Sent.</p></div>
                    <div className="text-right"><p className="text-xs font-semibold text-emerald-600 uppercase">Potential</p><p className="text-2xl font-bold text-emerald-900">{fmt(lhfTotal)}</p></div>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {lhf.map(deal => (
                    <div key={deal.id} className="p-4 flex justify-between items-center hover:bg-slate-50 transition">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center font-bold text-sm">{(deal.customer?.companyName || 'U').substring(0, 2).toUpperCase()}</div>
                        <div><h4 className="font-semibold text-slate-900">{deal.customer?.companyName}</h4><p className="text-xs text-slate-500">{deal.description || 'No description'}</p></div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right"><p className="font-bold text-slate-900">{fmt(Number(deal.estimatedRevenue))}</p><div className="flex items-center justify-end gap-2"><div className="w-12 bg-slate-200 rounded-full h-1.5"><div className="bg-emerald-500 h-1.5 rounded-full" style={{width: `${deal.probability}%`}}></div></div><span className="text-xs font-bold text-emerald-700">{deal.probability}%</span></div></div>
                        <Link href="/deals" className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-100">View →</Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-blue-500 to-violet-600 rounded-2xl p-8 text-white shadow-lg">
                <h3 className="text-xl font-bold mb-2">No deals in Negotiation right now.</h3>
                <p className="text-blue-100 mb-6">Focus on moving your Proposal deals to Negotiation by getting that PO!</p>
                <Link href="/deals" className="inline-block px-6 py-2 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition">Go to Deals →</Link>
              </div>
            )}
          </>
        )}
      </div>

      {showGuide && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-5 flex justify-between items-center"><h2 className="text-xl font-bold text-slate-900">📘 Calculation Formulas</h2><button onClick={() => setShowGuide(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600">✕</button></div>
            <div className="p-6 space-y-6">
              <section>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">🎯 Stage-Based Probability (Salesforce/HubSpot Model)</h3>
                <p className="text-xs text-slate-600 mb-3">Probability is strictly tied to the Sales Stage. Move the deal forward to increase probability automatically.</p>
                <div className="space-y-2">
                  <FormulaRow method="🌱 Prospecting" formula="10%  (Just a lead)" />
                  <FormulaRow method="🔍 Qualified" formula="30%  (Interest confirmed)" />
                  <FormulaRow method="📄 Proposal Sent" formula="60%  (Quotation sent)" />
                  <FormulaRow method="🤝 Negotiation" formula="85%  (Final terms/PO)" />
                  <FormulaRow method="🏆 Closed Won" formula="100% (Deal signed)" />
                </div>
              </section>
              <section><h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">💰 Revenue & Ratio</h3>
                <div className="space-y-3">
                  <CalcBox label="Weighted Revenue" formula="Estimated Revenue × (Probability ÷ 100)" example="RM 50,000 × 80% = RM 40,000" />
                  <CalcBox label="Weighted Forecast" formula="Sum of all Weighted Revenues (open deals)" example="RM 40,000 + RM 15,000 = RM 55,000" />
                  <CalcBox label="Weighted Ratio" formula="(Total Weighted ÷ Total Unweighted) × 100" example="(RM 55,000 ÷ RM 80,000) × 100 = 68.75%" />
                  <CalcBox label="Avg Probability" formula="Sum of Probabilities ÷ Number of Deals" example="(80 + 50 + 20) ÷ 3 = 50%" />
                </div>
              </section>
              <section><h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">⏱️ Duration</h3><CalcBox label="Deal Duration" formula="Deal Closed Date − Opened Date (days)" example="2024-03-15 − 2024-01-01 = 74 days (or 'Ongoing' if no close date)" /></section>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-slate-200 p-5 flex justify-end"><button onClick={() => setShowGuide(false)} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, sub, icon, color }: any) {
  return (<div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all duration-200 group"><div className="flex items-center justify-between mb-4"><span className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center text-xl group-hover:scale-110 transition-transform`}>{icon}</span></div><h3 className="text-sm font-medium text-slate-500">{title}</h3><p className="text-2xl font-bold text-slate-900 mt-1">{value}</p><p className="text-xs text-slate-400 mt-1">{sub}</p></div>);
}
function StepCard({ num, title, desc }: any) {
  return (<div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex gap-4 items-start"><div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">{num}</div><div><h4 className="font-semibold text-slate-900 text-sm">{title}</h4><p className="text-xs text-slate-500 mt-1">{desc}</p></div></div>);
}
function FormulaRow({ method, formula }: any) {
  return (<div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200"><div className="font-semibold text-slate-900 text-sm min-w-[110px]">{method}</div><div className="font-mono text-xs text-slate-700">{formula}</div></div>);
}
function CalcBox({ label, formula, example }: any) {
  return (<div className="bg-white border border-slate-200 rounded-lg p-4"><div className="font-semibold text-slate-900 text-sm mb-2">{label}</div><div className="font-mono text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded border border-slate-200 mb-2">{formula}</div><div className="text-xs text-slate-500 font-mono">💡 {example}</div></div>);
}
