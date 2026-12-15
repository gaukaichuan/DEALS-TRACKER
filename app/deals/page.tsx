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
    probability: '50', estimatedRevenue: '', quotationSent: false, rating: 'WARM', description: '',
    poNumber: '', attachmentName: '', attachmentData: ''
  });

  useEffect(() => {
    Promise.all([fetch('/api/deals').then(res => res.json()), fetch('/api/customers').then(res => res.json())])
      .then(([dealsData, customersData]) => { setDeals(Array.isArray(dealsData) ? dealsData : []); setCustomers(Array.isArray(customersData) ? customersData : []); setIsLoading(false); })
      .catch(console.error);
  }, []);

  const computeProbability = (method: string, f: typeof formData) => {
    if (method === 'MANUAL') return parseInt(f.probability) || 0;
    if (method === 'RATING') { const m: Record<string, number> = { HOT: 80, WARM: 50, COLD: 20 }; return m[f.rating] ?? 20; }
    if (method === 'TIME') { if (!f.projectClosedDate) return 10; const days = Math.ceil((new Date(f.projectClosedDate).getTime() - Date.now()) / 86400000); if (days < 0) return 100; if (days <= 15) return 90; if (days <= 30) return 60; return 30; }
    if (method === 'SIZE') { const r = parseFloat(f.estimatedRevenue) || 0; if (r > 50000) return 40; if (r > 10000) return 60; return 80; }
    let base = f.rating === 'HOT' ? 80 : f.rating === 'WARM' ? 50 : 20;
    if (f.quotationSent) base += 10;
    if (f.projectClosedDate) { const days = Math.ceil((new Date(f.projectClosedDate).getTime() - Date.now()) / 86400000); if (days < 0) base += 15; else if (days <= 30) base += 10; else if (days > 90) base -= 10; } else base -= 10;
    const rev = parseFloat(f.estimatedRevenue) || 0; if (rev > 100000) base -= 20; else if (rev > 50000) base -= 10;
    return Math.max(5, Math.min(95, base));
  };

  useEffect(() => {
    if (calcMethod === 'MANUAL') return;
    const prob = computeProbability(calcMethod, formData);
    if (formData.probability !== prob.toString()) setFormData(prev => ({ ...prev, probability: prob.toString() }));
  }, [calcMethod, formData.rating, formData.projectClosedDate, formData.estimatedRevenue, formData.quotationSent]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500000) { alert('File too large! Max 500KB for database storage.'); e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, attachmentName: file.name, attachmentData: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, probability: parseInt(formData.probability) || 0, estimatedRevenue: parseFloat(formData.estimatedRevenue) || 0 };
    const res = await fetch('/api/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (res.ok) { setDeals([await res.json(), ...deals]); setShowForm(false); setFormData({ customerId: '', openDate: '', projectStartDate: '', projectClosedDate: '', probability: '50', estimatedRevenue: '', quotationSent: false, rating: 'WARM', description: '', poNumber: '', attachmentName: '', attachmentData: '' }); setCalcMethod('BLENDED'); } 
    else { alert('Failed to save deal.'); }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const Papa = (await import('papaparse')).default;
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: async (results) => {
      if (confirm(`Import ${results.data.length} deals?`)) {
        const res = await fetch('/api/deals/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: results.data }) });
        const result = await res.json();
        alert(`✅ Success: ${result.success}\n❌ Failed: ${result.failed}\n${result.errors?.slice(0, 5).join('\n') || ''}`);
        window.location.reload();
      }
    }});
  };

  const totalPipeline = deals.reduce((sum, d) => sum + Number(d.estimatedRevenue || 0), 0);
  const weightedRevenue = deals.reduce((sum, d) => sum + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div><h1 className="text-2xl font-bold text-slate-900">Deals & Opportunities</h1><p className="text-slate-500 text-sm mt-1">Track your pipeline.</p></div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/deals/export" download="deals.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition flex items-center gap-2">📥 Export</a>
          <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition flex items-center gap-2 cursor-pointer">📤 Import<input type="file" accept=".csv" className="hidden" onChange={handleImport} /></label>
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New Deal</button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Add New Deal</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <label className="text-xs font-bold text-slate-700 uppercase">Probability Method</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {['BLENDED', 'RATING', 'TIME', 'SIZE', 'MANUAL'].map(m => (<button key={m} type="button" onClick={() => setCalcMethod(m)} className={`px-3 py-1.5 rounded-md text-xs font-semibold ${calcMethod === m ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-300'}`}>{m}</button>))}
              </div>
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Customer</label><select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.customerId} onChange={e => setFormData({...formData, customerId: e.target.value})}><option value="">Select...</option>{customers.map((c: any) => <option key={c.id} value={c.id}>{c.companyName}</option>)}</select></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">PO Number</label><input type="text" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.poNumber} onChange={e => setFormData({...formData, poNumber: e.target.value})} placeholder="e.g. PO-2023-001" /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Open Date</label><input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.openDate} onChange={e => setFormData({...formData, openDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Project Start</label><input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.projectStartDate} onChange={e => setFormData({...formData, projectStartDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Project Closed</label><input type="date" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.projectClosedDate} onChange={e => setFormData({...formData, projectClosedDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Rating</label><select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.rating} onChange={e => setFormData({...formData, rating: e.target.value})}><option value="HOT">🔥 HOT</option><option value="WARM">⚠️ WARM</option><option value="COLD">❄️ COLD</option></select></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Probability (%)</label><input type="number" readOnly={calcMethod !== 'MANUAL'} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm ${calcMethod !== 'MANUAL' ? 'bg-slate-100' : ''}`} value={formData.probability} onChange={e => setFormData({...formData, probability: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Est. Revenue (RM)</label><input type="number" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.estimatedRevenue} onChange={e => setFormData({...formData, estimatedRevenue: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Attachment (Max 500KB)</label><input type="file" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" onChange={handleFileChange} />{formData.attachmentName && <p className="text-xs text-emerald-600 mt-1">✅ {formData.attachmentName}</p>}</div>
            <div className="space-y-1.5 flex items-end"><label className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg w-full"><input type="checkbox" checked={formData.quotationSent} onChange={e => setFormData({...formData, quotationSent: e.target.checked})} /><span className="text-sm">Quotation Sent</span></label></div>
            <div className="space-y-1.5 md:col-span-2"><label className="text-xs font-semibold text-slate-500 uppercase">Description</label><textarea className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100"><button type="button" onClick={() => setShowForm(false)} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold">Cancel</button><button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold">Save Deal</button></div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50"><tr><th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Customer</th><th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">PO #</th><th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Prob</th><th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Revenue</th><th className="px-6 py-4 text-left text-xs font-semibold text-emerald-700 uppercase">Weighted</th><th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">File</th><th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Rating</th></tr></thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {deals.map((deal) => (
              <tr key={deal.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 text-sm font-medium text-slate-900">{deal.customer?.companyName}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{deal.poNumber || '-'}</td>
                <td className="px-6 py-4 text-sm">{deal.probability}%</td>
                <td className="px-6 py-4 text-sm font-semibold">RM {Number(deal.estimatedRevenue).toLocaleString()}</td>
                <td className="px-6 py-4 text-sm font-bold text-emerald-700">RM {Math.round((Number(deal.probability)/100)*Number(deal.estimatedRevenue)).toLocaleString()}</td>
                <td className="px-6 py-4 text-sm">{deal.attachmentName ? <a href={deal.attachmentData} download={deal.attachmentName} className="text-blue-600 hover:underline flex items-center gap-1">📎 View</a> : '-'}</td>
                <td className="px-6 py-4 text-sm"><span className={`px-2 py-1 rounded-full text-xs font-bold border ${deal.rating === 'HOT' ? 'bg-rose-50 text-rose-700 border-rose-200' : deal.rating === 'WARM' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>{deal.rating}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
