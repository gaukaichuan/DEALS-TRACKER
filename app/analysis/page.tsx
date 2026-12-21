'use client';
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Legend } from 'recharts';

export default function AnalysisPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analysis')
      .then(res => res.json())
      .then(data => { setData(data); setIsLoading(false); })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return (<div className="flex flex-col items-center justify-center h-64 gap-3"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="text-sm text-slate-500">Loading Analysis...</p></div>);
  if (!data) return <div className="p-6 text-red-600">Failed to load data.</div>;

  const { kpis, pipelineByStage, monthlyForecast, dealsByCountry, dealsByAgent, winLossData } = data;
  const formatRM = (val: number) => `RM ${val.toLocaleString()}`;

  return (
    <div className="space-y-6 bg-slate-50 min-h-screen p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">📊 Sales Analysis & Forecast</h1>
        <p className="text-slate-500 text-sm mt-1">Real-time business intelligence comparing Unweighted vs Weighted forecasts.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard label="Unweighted Pipeline" value={formatRM(kpis.totalPipeline)} sub="Total potential value" color="blue" />
        <KpiCard label="Weighted Forecast" value={formatRM(kpis.weightedForecast)} sub="Realistic expected revenue" color="emerald" />
        <KpiCard label="Win Rate" value={`${kpis.winRate}%`} sub="Closed deals" color="violet" />
        <KpiCard label="Avg Deal Size" value={formatRM(kpis.avgDealSize)} sub="Unweighted average" color="amber" />
        <KpiCard label="Open Deals" value={kpis.openCount} sub="Active in pipeline" color="blue" />
        <KpiCard label="Won Deals" value={kpis.wonCount} sub="Successfully closed" color="emerald" />
      </div>

      {/* Row 1: Forecast Trend (Unweighted vs Weighted) + Win/Loss */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-700 mb-4">📈 Monthly Forecast: Unweighted vs Weighted</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyForecast}>
                <defs>
                  <linearGradient id="colorUnweighted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorWeighted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v/1000}k`} />
                <Tooltip formatter={(value: number) => formatRM(value)} />
                <Legend />
                <Area type="monotone" dataKey="unweighted" name="Unweighted (Total Potential)" stroke="#3b82f6" fillOpacity={1} fill="url(#colorUnweighted)" />
                <Area type="monotone" dataKey="weighted" name="Weighted (Expected)" stroke="#10b981" fillOpacity={1} fill="url(#colorWeighted)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-700 mb-4">🥧 Deal Status Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={winLossData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={5} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {winLossData.map((entry: any, index: number) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Funnel (Unweighted vs Weighted) + Country */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-700 mb-4">🔻 Pipeline Funnel: Unweighted vs Weighted</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineByStage} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v/1000}k`} />
                <YAxis dataKey="stage" type="category" stroke="#64748b" fontSize={11} width={100} />
                <Tooltip formatter={(value: number) => formatRM(value)} />
                <Legend />
                <Bar dataKey="unweighted" name="Unweighted" fill="#93c5fd" radius={[0, 4, 4, 0]} />
                <Bar dataKey="weighted" name="Weighted" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-700 mb-4">🌍 Pipeline by Country (Unweighted)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dealsByCountry}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="country" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v/1000}k`} />
                <Tooltip formatter={(value: number) => formatRM(value)} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Agent Performance */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-700 mb-4">🏅 Top Agents by Pipeline Value (Unweighted)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dealsByAgent}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="agent" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v/1000}k`} />
              <Tooltip formatter={(value: number) => formatRM(value)} />
              <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  const map: Record<string, string> = {
    blue: 'text-blue-600', emerald: 'text-emerald-600',
    violet: 'text-violet-600', amber: 'text-amber-600',
  };
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</p>
      <p className={`text-xl font-bold mt-1 ${map[color]}`}>{value}</p>
      <p className="text-[10px] text-slate-400 mt-1">{sub}</p>
    </div>
  );
}
