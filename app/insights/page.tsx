'use client';
import { useState, useEffect } from 'react';

export default function InsightsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/deals')
      .then(res => res.json())
      .then(data => {
        // Only forecast OPEN deals (deals that haven't been closed yet)
        const openDeals = Array.isArray(data) ? data.filter(d => !d.projectClosedDate) : [];
        setDeals(openDeals);
        setIsLoading(false);
      })
      .catch(console.error);
  }, []);

  // Helper to format currency
  const formatMoney = (amount: number) => 'RM ' + Math.round(amount).toLocaleString();

  // Calculate totals
  const totalUnweighted = deals.reduce((sum, d) => sum + Number(d.estimatedRevenue || 0), 0);
  const totalWeighted = deals.reduce((sum, d) => sum + (Number(d.estimatedRevenue || 0) * (Number(d.probability || 0) / 100)), 0);
  const avgProbability = deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + Number(d.probability || 0), 0) / deals.length) : 0;

  // Group by Rating
  const byRating = {
    HOT: { unweighted: 0, weighted: 0, count: 0 },
    WARM: { unweighted: 0, weighted: 0, count: 0 },
    COLD: { unweighted: 0, weighted: 0, count: 0 },
  };
  
  deals.forEach(d => {
    const rev = Number(d.estimatedRevenue || 0);
    const prob = Number(d.probability || 0);
    // 👇 TypeScript fix: explicitly tell TS this is a valid key
    const rating = d.rating as keyof typeof byRating; 
    
    if (byRating[rating]) {
      byRating[rating].unweighted += rev;
      byRating[rating].weighted += rev * (prob / 100);
      byRating[rating].count += 1;
    }
  });

  // Group by Timeframe (Based on Project Closed Date)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const byTimeframe = {
    OVERDUE: { unweighted: 0, weighted: 0, count: 0 },
    NEXT_30: { unweighted: 0, weighted: 0, count: 0 },
    NEXT_90: { unweighted: 0, weighted: 0, count: 0 },
    FUTURE: { unweighted: 0, weighted: 0, count: 0 },
  };

  deals.forEach(d => {
    const rev = Number(d.estimatedRevenue || 0);
    const prob = Number(d.probability || 0);
    const weighted = rev * (prob / 100);

    if (!d.projectClosedDate) {
      byTimeframe.FUTURE.unweighted += rev;
      byTimeframe.FUTURE.weighted += weighted;
      byTimeframe.FUTURE.count += 1;
      return;
    }

    const closeDate = new Date(d.projectClosedDate);
    const diffTime = closeDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      byTimeframe.OVERDUE.unweighted += rev;
      byTimeframe.OVERDUE.weighted += weighted;
      byTimeframe.OVERDUE.count += 1;
    } else if (diffDays <= 30) {
      byTimeframe.NEXT_30.unweighted += rev;
      byTimeframe.NEXT_30.weighted += weighted;
      byTimeframe.NEXT_30.count += 1;
    } else if (diffDays <= 90) {
      byTimeframe.NEXT_90.unweighted += rev;
      byTimeframe.NEXT_90.weighted += weighted;
      byTimeframe.NEXT_90.count += 1;
    } else {
      byTimeframe.FUTURE.unweighted += rev;
      byTimeframe.FUTURE.weighted += weighted;
      byTimeframe.FUTURE.count += 1;
    }
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="text-sm text-slate-500">Calculating insights...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sales Insights</h1>
        <p className="text-slate-500 text-sm mt-1">Realistic expected revenue based on open deal probabilities.</p>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Total Pipeline (Unweighted)</p>
          <p className="text-3xl font-bold text-slate-900">{formatMoney(totalUnweighted)}</p>
          <p className="text-xs text-slate-400 mt-2">Best-case scenario if all deals close</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-50 to-white p-6 rounded-xl border border-emerald-200 shadow-sm">
          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-2">Weighted Forecast</p>
          <p className="text-3xl font-bold text-emerald-900">{formatMoney(totalWeighted)}</p>
          <p className="text-xs text-emerald-600 mt-2">Realistic expected revenue</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Open Deals</p>
          <p className="text-3xl font-bold text-slate-900">{deals.length}</p>
          <p className="text-xs text-slate-400 mt-2">Average Probability: <span className="font-semibold text-slate-700">{avgProbability}%</span></p>
        </div>
      </div>

      {/* Breakdown by Rating */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <span className="w-1 h-5 bg-blue-600 rounded-full"></span>
          Forecast by Deal Rating
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(byRating).map(([rating, data]) => {
            const ratio = data.unweighted > 0 ? (data.weighted / data.unweighted) * 100 : 0;
            const colorClass = rating === 'HOT' ? 'bg-rose-500' : rating === 'WARM' ? 'bg-amber-500' : 'bg-slate-400';
            const bgClass = rating === 'HOT' ? 'bg-rose-50 border-rose-100' : rating === 'WARM' ? 'bg-amber-50 border-amber-100' : 'bg-slate-50 border-slate-100';
            
            return (
              <div key={rating} className={`p-5 rounded-xl border ${bgClass}`}>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    {rating === 'HOT' && '🔥'} {rating === 'WARM' && '⚠️'} {rating === 'COLD' && '❄️'} {rating}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200">{data.count} deals</span>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Unweighted:</span>
                    <span className="font-semibold text-slate-900">{formatMoney(data.unweighted)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Weighted:</span>
                    <span className="font-bold text-emerald-700">{formatMoney(data.weighted)}</span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="w-full bg-white rounded-full h-2.5 border border-slate-200 overflow-hidden">
                    <div className={`h-2.5 rounded-full ${colorClass} transition-all duration-500`} style={{ width: `${ratio}%` }}></div>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 text-right">{Math.round(ratio)}% weighted ratio</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breakdown by Timeframe */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <span className="w-1 h-5 bg-emerald-600 rounded-full"></span>
          Forecast by Expected Close Date
        </h2>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Timeframe</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Deals</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Unweighted</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-emerald-700 uppercase tracking-wider">Weighted Forecast</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider w-1/3">Visual Ratio</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {Object.entries(byTimeframe).map(([key, data]) => {
                const ratio = data.unweighted > 0 ? (data.weighted / data.unweighted) * 100 : 0;
                const labels: Record<string, string> = {
                  OVERDUE: '🔴 Overdue',
                  NEXT_30: '⏳ Next 30 Days',
                  NEXT_90: '🗓️ Next 90 Days',
                  FUTURE: '🔭 Future (>90 Days)'
                };
                return (
                  <tr key={key} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">{labels[key]}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{data.count}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{formatMoney(data.unweighted)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-emerald-700">{formatMoney(data.weighted)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div className="bg-blue-500 h-2 rounded-full transition-all duration-500" style={{ width: `${ratio}%` }}></div>
                        </div>
                        <span className="text-xs font-medium text-slate-500 w-10 text-right">{Math.round(ratio)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
