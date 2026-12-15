'use client';
import { useState, useEffect } from 'react';

export default function DealsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [calcMethod, setCalcMethod] = useState('BLENDED');

  const [formData, setFormData] = useState({
    customerId: '', openDate: '', projectStartDate: '', projectClosedDate: '',
    probability: '50', estimatedRevenue: '', quotationSent: false, rating: 'WARM', description: ''
  });

  useEffect(() => {
    Promise.all([
      fetch('/api/deals').then(res => res.json()),
      fetch('/api/customers').then(res => res.json())
    ]).then(([dealsData, customersData]) => {
      setDeals(Array.isArray(dealsData) ? dealsData : []);
      setCustomers(Array.isArray(customersData) ? customersData : []);
      setIsLoading(false);
    }).catch(console.error);
  }, []);

  const computeProbability = (method: string, f: typeof formData) => {
    if (method === 'MANUAL') return parseInt(f.probability) || 0;
    if (method === 'RATING') {
      const m: Record<string, number> = { HOT: 80, WARM: 50, COLD: 20 };
      return m[f.rating] ?? 20;
    }
    if (method === 'TIME') {
      if (!f.projectClosedDate) return 10;
      const days = Math.ceil((new Date(f.projectClosedDate).getTime() - Date.now()) / 86400000);
      if (days < 0) return 100;
      if (days <= 15) return 90;
      if (days <= 30) return 60;
      return 30;
    }
    if (method === 'SIZE') {
      const r = parseFloat(f.estimatedRevenue) || 0;
      if (r > 50000) return 40;
      if (r > 10000) return 60;
      return 80;
    }
    // BLENDED
    let base = f.rating === 'HOT' ? 80 : f.rating === 'WARM' ? 50 : 20;
    if (f.quotationSent) base += 10;
    if (f.projectClosedDate) {
      const days = Math.ceil((new Date(f.projectClosedDate).getTime() - Date.now()) / 86400000);
      if (days < 0) base += 15;
      else if (days <= 30) base += 10;
      else if (days > 90) base -= 10;
    } else base -= 10;
    const rev = parseFloat(f.estimatedRevenue) || 0;
    if (rev > 100000) base -= 20;
    else if (rev > 50000) base -= 10;
    return Math.max(5, Math.min(95, base));
  };

  const getBlendedBreakdown = (f: typeof formData) => {
    const parts: { label: string; delta: number; note: string }[] = [];
    const base = f.rating === 'HOT' ? 80 : f.rating === 'WARM' ? 50 : 20;
    parts.push({ label: 'Rating', delta: base, note: f.rating });
    if (f.quotationSent) parts.push({ label: 'Quotation Sent', delta: +10, note: 'buying signal' });
    if (f.projectClosedDate) {
      const days = Math.ceil((new Date(f.projectClosedDate).getTime() - Date.now()) / 86400000);
      if (days < 0) parts.push({ label: 'Overdue', delta: +15, note: `${days}d` });
      else if (days <= 30) parts.push({ label: 'Closing soon', delta: +10, note: `${days}d` });
      else if (days > 90) parts.push({ label: 'Far out', delta: -10, note: `${days}d` });
    } else parts.push({ label: 'No close date', delta: -10, note: 'unknown timing' });
    const rev = parseFloat(f.estimatedRevenue) || 0;
    if (rev > 100000) parts.push({ label: 'Large deal', delta: -20, note: `RM ${rev.toLocaleString()}` });
    else if (rev > 50000) parts.push({ label: 'Mid deal', delta: -10, note: `RM ${rev.toLocaleString()}` });
    return parts;
  };

  useEffect(() => {
    if (calcMethod === 'MANUAL') return;
    const prob = computeProbability(calcMethod, formData);
    if (formData.probability !== prob.toString()) {
      setFormData(prev => ({ ...prev, probability: prob.toString() }));
    }
  }, [calcMethod, formData.rating, formData.projectClosedDate, formData.estimatedRevenue, formData.quotationSent]);

  const getFormulaDisplay = () => {
    if (calcMethod === 'MANUAL') return { rule: 'No formula applied — you control the value directly.', live: `P = ${formData.probability}% (manual input)`, warning: null };
    if (calcMethod === 'RATING') {
      const map: Record<string, number> = { HOT: 80, WARM: 50, COLD: 20 };
      const val = map[formData.rating] ?? 20;
      return { rule: 'HOT → 80% | WARM → 50% | COLD → 20%', live: `Rating = ${formData.rating} → P = ${val}%`, warning: null };
    }
    if (calcMethod === 'TIME') {
      if (!formData.projectClosedDate) return { rule: 'Overdue → 100% | ≤15 days → 90% | ≤30 days → 60% | >30 days → 30%', live: null, warning: 'Set a "Project Closed Date" to calculate probability' };
      const days = Math.ceil((new Date(formData.projectClosedDate).getTime() - Date.now()) / 86400000);
      let val = 30, tier = '>30 days → 30%';
      if (days < 0) { val = 100; tier = 'Overdue → 100%'; }
      else if (days <= 15) { val = 90; tier = '≤15 days → 90%'; }
      else if (days <= 30) { val = 60; tier = '≤30 days → 60%'; }
      return { rule: 'Overdue → 100% | ≤15 days → 90% | ≤30 days → 60% | >30 days → 30%', live: `Days to close = ${days} → ${tier} → P = ${val}%`, warning: null };
    }
    if (calcMethod === 'SIZE') {
      const rev = parseFloat(formData.estimatedRevenue) || 0;
      if (rev <= 0) return { rule: '≤ RM 10,000 → 80% | > RM 10,000 → 60% | > RM 50,000 → 40%', live: null, warning: 'Enter an "Estimated Revenue" to calculate probability' };
      let val = 80, tier = '≤ RM 10,000 → 80%';
      if (rev > 50000) { val = 40; tier = '> RM 50,000 → 40%'; }
      else if (rev > 10000) { val = 60; tier = '> RM 10,000 → 60%'; }
      return { rule: '≤ RM 10,000 → 80% | > RM 10,000 → 60% | > RM 50,000 → 40%', live: `Revenue = RM ${rev.toLocaleString()} → ${tier} → P = ${val}%`, warning: null };
    }
    if (calcMethod === 'BLENDED') {
      const parts = getBlendedBreakdown(formData);
      const total = computeProbability('BLENDED', formData);
      const live = parts.map(p => `${p.delta >= 0 ? '+' : ''}${p.delta} (${p.label})`).join('  ') + `  →  P = ${total}%`;
      return { rule: 'Base(Rating) + Quotation + Timing − Size penalty (clamped 5–95%)', live, warning: null };
    }
    return { rule: '', live: null, warning: null };
  };

  const formula = getFormulaDisplay();

  const calculateDuration = (start: string, end: string | null) => {
    if (!end) return 'Ongoing';
    const diffDays = Math.ceil(Math.abs(new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24));
    return `${diffDays} days`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, probability: parseInt(formData.probability) || 0, estimatedRevenue: parseFloat(formData.estimatedRevenue) || 0 };
    const res = await fetch('/api/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (res.ok) {
      setDeals([await res.json(), ...deals]);
      setShowForm(false);
      setFormData({ customerId: '', openDate: '', projectStartDate: '', projectClosedDate: '', probability: '50', estimatedRevenue: '', quotationSent: false, rating: 'WARM', description: '' });
      setCalcMethod('BLENDED');
    } else { alert('Failed to save deal.'); }
  };

  const getRatingBadge = (rating: string) => {
    switch (rating) { case 'HOT': return 'bg-rose-50 text-rose-700 border-rose-200'; case 'WARM': return 'bg-amber-50 text-amber-700 border-amber-200'; default: return 'bg-slate-50 text-slate-700 border-slate-200'; }
  };

  // 👇 CURRENCY CHANGED TO RM
  const totalPipeline = deals.reduce((sum, d) => sum + Number(d.estimatedRevenue || 0), 0);
  const weightedRevenue = deals.reduce((sum, d) => sum + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);
  const activeDeals = deals.filter(d => !d.projectClosedDate).length;

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <p className="text-sm text-slate-500">Loading your pipeline...</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Deals & Opportunities</h1>
          <p className="text-slate-500 text-sm mt-1">Track your pipeline, manage probabilities, and close more deals.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm shadow-blue-200 flex items-center gap-2 active:scale-95">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          {showForm ? 'Cancel' : 'New Deal'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Pipeline</p>
            <p className="text-xl font-bold text-slate-900">RM {totalPipeline.toLocaleString()}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center gap-4 bg-emerald-50/30">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Weighted Revenue</p>
            <p className="text-xl font-bold text-emerald-900">RM {Math.round(weightedRevenue).toLocaleString()}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center text-violet-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Deals</p>
            <p className="text-xl font-bold text-slate-900">{activeDeals}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" /></svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Avg Probability</p>
            <p className="text-xl font-bold text-slate-900">{deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + Number(d.probability || 0), 0) / deals.length) : 0}%</p>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
              Add New Deal
            </h2>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                Probability Calculation Method
              </label>
              <div className="flex flex-wrap gap-2 mt-2">
                {[
                  { id: 'BLENDED', label: '⚡ Smart (Blended)' },
                  { id: 'RATING', label: 'By Rating (HOT/WARM/COLD)' },
                  { id: 'TIME', label: 'By Days to Close' },
                  { id: 'SIZE', label: 'By Deal Size (RM)' },
                  { id: 'MANUAL', label: 'Manual Entry' }
                ].map(method => (
                  <button key={method.id} type="button" onClick={() => setCalcMethod(method.id)} className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${calcMethod === method.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'}`}>{method.label}</button>
                ))}
              </div>
              <div className="mt-4 bg-white border border-blue-200 rounded-lg p-3.5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded">ƒ(x) Formula</span>
                  <span className="text-[10px] text-slate-400">updates live as you type</span>
                </div>
                <p className="font-mono text-xs text-slate-600 bg-slate-50 rounded px-2.5 py-1.5 border border-slate-100">{formula.rule}</p>
                {formula.live ? (
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Applied:</span>
                    <span className="font-mono text-xs text-slate-800 font-semibold">{formula.live}</span>
                  </div>
                ) : formula.warning ? (
                  <div className="mt-2 flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    <span className="text-xs font-medium">{formula.warning}</span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</label>
              <select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition bg-white" value={formData.customerId} onChange={e => setFormData({ ...formData, customerId: e.target.value })}>
                <option value="">Select a customer...</option>
                {customers.map((c: any) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Open Date</label>
              <input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" value={formData.openDate} onChange={e => setFormData({ ...formData, openDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Project Start</label>
              <input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" value={formData.projectStartDate} onChange={e => setFormData({ ...formData, projectStartDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Project Closed Date</label>
              <input type="date" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" value={formData.projectClosedDate} onChange={e => setFormData({ ...formData, projectClosedDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Rating</label>
              <select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition bg-white" value={formData.rating} onChange={e => setFormData({ ...formData, rating: e.target.value })}>
                <option value="HOT">🔥 HOT</option>
                <option value="WARM">⚠️ WARM</option>
                <option value="COLD">❄️ COLD</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Probability (%) {calcMethod !== 'MANUAL' && <span className="text-blue-600 normal-case">🔒 auto</span>}
              </label>
              <input type="number" min="0" max="100" required readOnly={calcMethod !== 'MANUAL'} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition ${calcMethod !== 'MANUAL' ? 'bg-slate-100 text-slate-700 cursor-not-allowed font-bold' : 'bg-white'}`} value={formData.probability} onChange={e => setFormData({ ...formData, probability: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Est. Revenue (RM)</label>
              <input type="number" min="0" step="0.01" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" value={formData.estimatedRevenue} onChange={e => setFormData({ ...formData, estimatedRevenue: e.target.value })} />
            </div>
            <div className="space-y-1.5 flex items-end pb-1">
              <label className="flex items-center gap-3 cursor-pointer select-none p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition w-full">
                <input type="checkbox" className="w-5 h-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500/20" checked={formData.quotationSent} onChange={e => setFormData({ ...formData, quotationSent: e.target.checked })} />
                <span className="text-sm font-medium text-slate-700">Quotation has been sent</span>
              </label>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Description & Notes</label>
              <textarea placeholder="Add any relevant notes, project scope, or next steps..." className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition resize-none" rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100 mt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition">Cancel</button>
              <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition shadow-sm shadow-blue-200 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                Save Deal
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Duration</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Probability</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Est. Revenue</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-emerald-700 uppercase tracking-wider bg-emerald-50/50">Weighted Revenue</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Quotation</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Rating</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {deals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <svg className="w-12 h-12 mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                      <p className="text-sm font-medium text-slate-500">No deals found</p>
                      <p className="text-xs text-slate-400 mt-1">Click "New Deal" to add your first opportunity.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                deals.map((deal) => {
                  const weightedRev = (Number(deal.probability || 0) / 100) * Number(deal.estimatedRevenue || 0);
                  return (
                    <tr key={deal.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-slate-900">{deal.customer?.companyName || 'Unknown'}</div>
                        {deal.description && <div className="text-xs text-slate-500 mt-0.5 truncate max-w-[200px]">{deal.description}</div>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          {calculateDuration(deal.projectStartDate, deal.projectClosedDate)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div className={`h-1.5 rounded-full transition-all duration-500 ${deal.probability >= 70 ? 'bg-emerald-500' : deal.probability >= 40 ? 'bg-amber-500' : 'bg-slate-400'}`} style={{ width: `${deal.probability}%` }}></div>
                          </div>
                          <span className="text-xs font-semibold text-slate-700 w-8">{deal.probability}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">RM {Number(deal.estimatedRevenue).toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-emerald-700 bg-emerald-50/30">RM {Math.round(weightedRev).toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {deal.quotationSent ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            Sent
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${getRatingBadge(deal.rating)}`}>
                          {deal.rating === 'HOT' && '🔥 '}{deal.rating === 'WARM' && '⚠️ '}{deal.rating === 'COLD' && '❄️ '}{deal.rating}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
