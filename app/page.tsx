'use client';
import { useState, useEffect } from 'react';

export default function DashboardPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/deals').then(r => r.json()),
      fetch('/api/orders').then(r => r.json()),
      fetch('/api/customers').then(r => r.json()),
    ])
      .then(([d, o, c]) => {
        setDeals(Array.isArray(d) ? d : []);
        setOrders(Array.isArray(o) ? o : []);
        setCustomers(Array.isArray(c) ? c : []);
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  // ---------- helpers ----------
  const daysIdle = (d: any) => {
    if (!d) return 0;
    return Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  };
  const openDeals = deals.filter(x => x.status === 'OPEN');
  const wonDeals = deals.filter(x => x.status === 'WON');
  const lostDeals = deals.filter(x => x.status === 'LOST');
  const cancelDeals = deals.filter(x => x.status === 'CANCEL');
  const terminal = wonDeals.length + lostDeals.length + cancelDeals.length;
  const winRate = terminal ? Math.round((wonDeals.length / terminal) * 100) : 0;

  const totalPipeline = openDeals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  const weightedForecast = openDeals.reduce((s, d) => s + (Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0), 0);
  const staleDeals = openDeals.filter(d => daysIdle(d.lastMutationDate) >= 14);

  // funnel stages (active pipeline only)
  const stages = [
    { p: 1, label: 'New lead' },
    { p: 5, label: 'Pre-screen / RFI' },
    { p: 10, label: 'Market survey' },
    { p: 25, label: 'RFQ / Tender (ITB)' },
    { p: 50, label: 'Tech clarification' },
    { p: 75, label: 'Techno-com' },
    { p: 90, label: 'Verbal confirmation' },
  ];
  const funnel = stages.map(s => {
    const list = openDeals.filter(d => Number(d.probability) === s.p);
    return { ...s, count: list.length, value: list.reduce((a, d) => a + Number(d.estimatedRevenue || 0), 0) };
  });
  const maxFunnel = Math.max(1, ...funnel.map(f => f.count), wonDeals.length);

  // loss reasons
  const reasonMap: Record<string, { count: number; value: number }> = {};
  [...lostDeals, ...cancelDeals].forEach(d => {
    const key = (d.reason || 'Not specified').trim() || 'Not specified';
    if (!reasonMap[key]) reasonMap[key] = { count: 0, value: 0 };
    reasonMap[key].count++;
    reasonMap[key].value += Number(d.estimatedRevenue || 0);
  });
  const topReasons = Object.entries(reasonMap).sort((a, b) => b[1].count - a[1].count).slice(0, 5);
  const improvementNotes = [...lostDeals, ...cancelDeals].filter(d => d.improvement && d.improvement.trim()).slice(0, 4);

  // by country
  const countryMap: Record<string, { count: number; value: number }> = {};
  openDeals.forEach(d => {
    const c = d.customer?.country || 'Unassigned';
    if (!countryMap[c]) countryMap[c] = { count: 0, value: 0 };
    countryMap[c].count++;
    countryMap[c].value += Number(d.estimatedRevenue || 0);
  });
  const countries = Object.entries(countryMap).sort((a, b) => b[1].value - a[1].value).slice(0, 6);
  const maxCountry = Math.max(1, ...countries.map(c => c[1].value));

  // agents / partners
  const agg = (field: string) => {
    const m: Record<string, number> = {};
    openDeals.forEach(d => { const k = d[field]; if (k) m[k] = (m[k] || 0) + Number(d.estimatedRevenue || 0); });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
  };
  const topAgents = agg('agent');
  const topPartners = agg('partner');

  // avg duration
  const withDur = deals.filter(d => d.projectDuration != null);
  const avgDur = withDur.length ? (withDur.reduce((s, d) => s + Number(d.projectDuration), 0) / withDur.length).toFixed(1) : '0';

  // tender split
  const tenderValue = openDeals.filter(d => d.tender).reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  const directValue = totalPipeline - tenderValue;

  // conversion
  const bookedPct = wonDeals.length ? Math.min(100, Math.round((orders.length / wonDeals.length) * 100)) : 0;

  if (isLoading) return (<div className="flex flex-col items-center justify-center h-64 gap-3"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="text-sm text-slate-500">Loading insights...</p></div>);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sales Insights</h1>
        <p className="text-slate-500 text-sm mt-1">Pipeline health, win/loss analysis, and at-risk deals.</p>
      </div>

      {/* Row 1: KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi icon="💼" color="blue" label="Total Pipeline" value={`RM ${totalPipeline.toLocaleString()}`} sub={`${openDeals.length} active deals`} />
        <Kpi icon="🎯" color="emerald" label="Weighted Forecast" value={`RM ${Math.round(weightedForecast).toLocaleString()}`} sub="Realistic expected revenue" />
        <Kpi icon="🏆" color="violet" label="Win Rate" value={`${winRate}%`} sub={`${wonDeals.length} won / ${terminal} closed`} />
        <Kpi icon="⚠️" color="rose" label="Stale Deals" value={`${staleDeals.length}`} sub="No update in 14+ days" />
      </div>

      {/* Row 2: Funnel + Win/Loss */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="🔻 Pipeline Funnel" sub="Active deals by stage">
          <div className="space-y-2.5">
            {funnel.map(f => (
              <div key={f.p}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700">{f.p}% · {f.label}</span>
                  <span className="text-slate-500">{f.count} deals · RM {f.value.toLocaleString()}</span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-2.5 rounded-full bg-gradient-to-r from-blue-500 to-blue-400" style={{ width: `${(f.count / maxFunnel) * 100}%` }}></div>
                </div>
              </div>
            ))}
            <div className="pt-2 mt-2 border-t border-slate-100">
              <div className="flex justify-between text-xs mb-1">
                <span className="font-bold text-emerald-700">100% · 🏆 Won</span>
                <span className="text-emerald-600 font-semibold">{wonDeals.length} deals · RM {wonDeals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0).toLocaleString()}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${(wonDeals.length / maxFunnel) * 100}%` }}></div>
              </div>
            </div>
          </div>
        </Card>

        <Card title="📊 Win / Loss Analysis" sub={`${lostDeals.length} lost · ${cancelDeals.length} cancelled`}>
          {topReasons.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No lost/cancelled deals yet.</p>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Top Loss Reasons</p>
                {topReasons.map(([reason, v]) => (
                  <div key={reason} className="flex justify-between items-center text-sm bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
                    <span className="text-slate-700 truncate pr-2">{reason}</span>
                    <span className="text-rose-700 font-semibold whitespace-nowrap">{v.count} · RM {v.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              {improvementNotes.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">💡 Recent Improvement Notes</p>
                  <ul className="space-y-1.5">
                    {improvementNotes.map((d, i) => (
                      <li key={i} className="text-xs text-slate-600 flex gap-2"><span className="text-emerald-500">•</span><span>{d.improvement}</span></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Row 3: At-Risk + Country */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="⚠️ Needs Attention" sub="Open deals idle 14+ days">
          {staleDeals.length === 0 ? (
            <p className="text-sm text-emerald-600 py-6 text-center">✅ All deals are being actively worked.</p>
          ) : (
            <div className="overflow-x-auto -mx-2">
              <table className="w-full text-sm">
                <thead><tr className="text-[10px] font-bold text-slate-500 uppercase">
                  <th className="px-2 py-2 text-left">Customer</th><th className="px-2 py-2 text-left">Stage</th><th className="px-2 py-2 text-right">Value</th><th className="px-2 py-2 text-right">Idle</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {staleDeals.slice(0, 8).map(d => (
                    <tr key={d.id}>
                      <td className="px-2 py-2 font-semibold text-slate-800">{d.customer?.companyName || 'Unknown'}</td>
                      <td className="px-2 py-2 text-slate-500">{d.probability}%</td>
                      <td className="px-2 py-2 text-right font-semibold text-slate-900">RM {Number(d.estimatedRevenue).toLocaleString()}</td>
                      <td className="px-2 py-2 text-right"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">{daysIdle(d.lastMutationDate)}d</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="🌍 Pipeline by Country" sub="Open deal value">
          {countries.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">No data.</p> : (
            <div className="space-y-2.5">
              {countries.map(([name, v]) => (
                <div key={name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">{name}</span>
                    <span className="text-slate-500">{v.count} · RM {v.value.toLocaleString()}</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-2.5 rounded-full bg-violet-500" style={{ width: `${(v.value / maxCountry) * 100}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Row 4: Contributors + conversion + duration + tender */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card title="🏅 Top Agents" small>
          {topAgents.length === 0 ? <p className="text-xs text-slate-400 py-4 text-center">None assigned</p> : topAgents.map(([name, val], i) => (
            <div key={name} className="flex justify-between text-sm py-1 border-b border-slate-50 last:border-0">
              <span className="text-slate-700 truncate">{i + 1}. {name}</span><span className="font-semibold text-slate-900">RM {val.toLocaleString()}</span>
            </div>
          ))}
        </Card>
        <Card title="🤝 Top Partners" small>
          {topPartners.length === 0 ? <p className="text-xs text-slate-400 py-4 text-center">None assigned</p> : topPartners.map(([name, val], i) => (
            <div key={name} className="flex justify-between text-sm py-1 border-b border-slate-50 last:border-0">
              <span className="text-slate-700 truncate">{i + 1}. {name}</span><span className="font-semibold text-slate-900">RM {val.toLocaleString()}</span>
            </div>
          ))}
        </Card>
        <Card title="📦 Won → Orders" small>
          <div className="text-center py-2">
            <p className="text-3xl font-bold text-emerald-600">{bookedPct}%</p>
            <p className="text-xs text-slate-500 mt-1">{orders.length} orders booked from {wonDeals.length} won deals</p>
          </div>
        </Card>
        <Card title="📐 Avg Duration" small>
          <div className="text-center py-2">
            <p className="text-3xl font-bold text-blue-600">{avgDur}<span className="text-base text-slate-400 font-normal"> mo</span></p>
            <p className="text-xs text-slate-500 mt-1">🏛️ Tender RM {tenderValue.toLocaleString()} · Direct RM {directValue.toLocaleString()}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ icon, color, label, value, sub }: { icon: string; color: string; label: string; value: string; sub: string }) {
  const map: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600', emerald: 'bg-emerald-100 text-emerald-600',
    violet: 'bg-violet-50 text-violet-600', rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${map[color]}`}>{icon}</div>
      <div><p className="text-xs font-semibold text-slate-500 uppercase">{label}</p><p className="text-xl font-bold text-slate-900">{value}</p><p className="text-[11px] text-slate-400">{sub}</p></div>
    </div>
  );
}

function Card({ title, sub, children, small }: { title: string; sub?: string; children: any; small?: boolean }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="mb-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><span className="w-1 h-5 bg-blue-600 rounded-full"></span>{title}</h2>
        {sub && <p className="text-xs text-slate-500 mt-0.5 ml-3">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
