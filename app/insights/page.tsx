'use client';
import { useEffect, useState } from 'react';

export default function InsightsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/deals')
      .then(res => res.json())
      .then(data => {
        setDeals(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(err => { console.error(err); setLoading(false); });
  }, []);

  const fmt = (n: number) => 'RM ' + Math.round(n).toLocaleString();

  // Open deals = deals without a closed date
  const openDeals = deals.filter(d => !d.projectClosedDate);
  
  // All deals for pipeline calculations (including overdue with past closed dates)
  const allDealsForPipeline = deals.filter(d => {
    if (!d.projectClosedDate) return true; // no date = still open
    const closed = new Date(d.projectClosedDate);
    const today = new Date(); today.setHours(0,0,0,0);
    return closed >= today; // future closed dates = still in pipeline
  });

  const totalPipeline = allDealsForPipeline.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  const weightedForecast = allDealsForPipeline.reduce((s, d) => s + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);
  const avgProb = allDealsForPipeline.length > 0 ? Math.round(allDealsForPipeline.reduce((s, d) => s + Number(d.probability || 0), 0) / allDealsForPipeline.length) : 0;

  // Forecast by Rating (using all pipeline deals)
  const ratingGroups = ['HOT', 'WARM', 'COLD'].map(rating => {
    const group = allDealsForPipeline.filter(d => d.rating === rating);
    const unweighted = group.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
    const weighted = group.reduce((s, d) => s + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);
    const ratio = unweighted > 0 ? (weighted / unweighted) * 100 : 0;
    return { rating, count: group.length, unweighted, weighted, ratio };
  });

  // Forecast by Timeframe
  const today = new Date(); today.setHours(0,0,0,0);
  const in30 = new Date(today); in30.setDate(today.getDate() + 30);
  const in90 = new Date(today); in90.setDate(today.getDate() + 90);

  const timeframeGroups = [
    {
      label: 'Overdue', icon: '🔴',
      deals: allDealsForPipeline.filter(d => d.projectClosedDate && new Date(d.projectClosedDate) < today),
    },
    {
      label: 'Next 30 Days', icon: '⏳',
      deals: allDealsForPipeline.filter(d => {
        if (!d.projectClosedDate) return false;
        const cd = new Date(d.projectClosedDate);
        return cd >= today && cd <= in30;
      }),
    },
    {
      label: 'Next 90 Days', icon: '🗓️',
      deals: allDealsForPipeline.filter(d => {
        if (!d.projectClosedDate) return false;
        const cd = new Date(d.projectClosedDate);
        return cd > in30 && cd <= in90;
      }),
    },
    {
      label: 'Future (>90 Days)', icon: '🔭',
      deals: allDealsForPipeline.filter(d => {
        if (!d.projectClosedDate) return true; // no date = future
        return new Date(d.projectClosedDate) > in90;
      }),
    },
  ].map(g => {
    const unweighted = g.deals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
    const weighted = g.deals.reduce((s, d) => s + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);
    const ratio = unweighted > 0 ? (weighted / unweighted) * 100 : 0;
    return { ...g, count: g.deals.length, unweighted, weighted, ratio };
  });

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <p className="text-sm text-slate-500">Loading insights...</p>
    </div>
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sales Insights</h1>
        <p className="text-slate-500 text-sm mt-1">Realistic expected revenue based on deal probabilities.</p>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Pipeline (Unweighted)</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{fmt(totalPipeline)}</p>
          <p className="text-xs text-slate-400 mt-2">Best-case scenario if all deals close</p>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200 p-6 shadow-sm bg-emerald-50/30">
          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Weighted Forecast</p>
          <p className="text-3xl font-bold text-emerald-900 mt-2">{fmt(weightedForecast)}</p>
          <p className="text-xs text-emerald-600 mt-2">Realistic expected revenue</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Open Deals</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{openDeals.length}</p>
          <p className="text-xs text-slate-400 mt-2">Average Probability: <span className="font-semibold text-slate-700">{avgProb}%</span></p>
        </div>
      </div>

      {/* Forecast by Deal Rating */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
          Forecast by Deal Rating
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ratingGroups.map(g => {
            const colors: Record<string, { bg: string; border: string; text: string; bar: string }> = {
              HOT: { bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-900', bar: 'bg-rose-500' },
              WARM: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-900', bar: 'bg-amber-500' },
              COLD: { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-900', bar: 'bg-slate-400' },
            };
            const c = colors[g.rating];
            return (
              <div key={g.rating} className={`${c.bg} rounded-xl border ${c.border} p-5`}>
                <div className="flex justify-between items-center mb-3">
                  <h3 className={`text-lg font-bold ${c.text} flex items-center gap-2`}>
                    {g.rating === 'HOT' && '🔥'}{g.rating === 'WARM' && '⚠️'}{g.rating === 'COLD' && '❄️'} {g.rating}
                  </h3>
                  <span className="text-xs font-semibold bg-white px-2 py-1 rounded border border-slate-200">{g.count} deals</span>
                </div>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between"><span className="text-slate-600">Unweighted:</span><span className="font-semibold">{fmt(g.unweighted)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-600">Weighted:</span><span className="font-bold text-emerald-700">{fmt(g.weighted)}</span></div>
                </div>
                <div className="mt-4">
                  <div className="w-full bg-white rounded-full h-2.5 border border-slate-200 overflow-hidden">
                    <div className={`${c.bar} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${g.ratio}%` }}></div>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1.5 font-mono bg-white/60 p-1.5 rounded border border-slate-200 flex justify-between items-center">
                    <span>{fmt(g.weighted)} ÷ {fmt(g.unweighted)}</span>
                    <span className="font-bold text-slate-700">{Math.round(g.ratio)}% Ratio</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Forecast by Expected Close Date */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <span className="w-1 h-6 bg-emerald-600 rounded-full"></span>
          Forecast by Expected Close Date
        </h2>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Timeframe</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Deals</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Unweighted</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-emerald-700 uppercase bg-emerald-50/50">Weighted Forecast</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Visual Ratio</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {timeframeGroups.map((g, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-slate-900 flex items-center gap-2">
                      <span>{g.icon}</span> {g.label}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{g.count}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{fmt(g.unweighted)}</td>
                    <td className="px-6 py-4 text-sm font-bold text-emerald-700 bg-emerald-50/30">{fmt(g.weighted)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 mb-1">
                        <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div className="bg-blue-500 h-2 rounded-full transition-all duration-500" style={{ width: `${g.ratio}%` }}></div>
                        </div>
                        <span className="text-xs font-bold text-slate-700 w-10 text-right">{Math.round(g.ratio)}%</span>
                      </div>
                      <p className="text-[9px] text-slate-400 font-mono truncate" title={`${fmt(g.weighted)} divided by ${fmt(g.unweighted)}`}>
                        {fmt(g.weighted)} ÷ {fmt(g.unweighted)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
