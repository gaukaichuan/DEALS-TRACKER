'use client';
import { useState, useEffect } from 'react';

export default function DealsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [calcMethod, setCalcMethod] = useState('BLENDED');
  const [selectedDeal, setSelectedDeal] = useState<any>(null);
  const [editingDeal, setEditingDeal] = useState<any>(null);

  const [formData, setFormData] = useState({
    customerId: '', openDate: '', projectStartDate: '', projectClosedDate: '',
    probability: '50', estimatedRevenue: '', quotationSent: false, rating: 'WARM', description: '',
    poNumber: '', attachmentName: '', attachmentData: ''
  });

  useEffect(() => {
    Promise.all([fetch('/api/deals').then(res => res.json()), fetch('/api/customers').then(res => res.json())])
      .then(([dealsData, customersData]) => {
        setDeals(Array.isArray(dealsData) ? dealsData : []);
        setCustomers(Array.isArray(customersData) ? customersData : []);
        setIsLoading(false);
      })
      .catch(console.error);
  }, []);

  const computeProbability = (method: string, f: typeof formData) => {
    if (method === 'MANUAL') return parseInt(f.probability) || 0;
    if (method === 'RATING') { const m: Record<string, number> = { HOT: 80, WARM: 50, COLD: 20 }; return m[f.rating] ?? 20; }
    if (method === 'TIME') {
      if (!f.projectClosedDate) return 10;
      const days = Math.ceil((new Date(f.projectClosedDate).getTime() - Date.now()) / 86400000);
      if (days < 0) return 100; if (days <= 15) return 90; if (days <= 30) return 60; return 30;
    }
    if (method === 'SIZE') { const r = parseFloat(f.estimatedRevenue) || 0; if (r > 50000) return 40; if (r > 10000) return 60; return 80; }
    let base = f.rating === 'HOT' ? 80 : f.rating === 'WARM' ? 50 : 20;
    if (f.quotationSent) base += 10;
    if (f.projectClosedDate) {
      const days = Math.ceil((new Date(f.projectClosedDate).getTime() - Date.now()) / 86400000);
      if (days < 0) base += 15; else if (days <= 30) base += 10; else if (days > 90) base -= 10;
    } else base -= 10;
    const rev = parseFloat(f.estimatedRevenue) || 0;
    if (rev > 100000) base -= 20; else if (rev > 50000) base -= 10;
    return Math.max(5, Math.min(95, base));
  };

  useEffect(() => {
    if (calcMethod === 'MANUAL') return;
    const prob = computeProbability(calcMethod, formData);
    if (formData.probability !== prob.toString()) setFormData(prev => ({ ...prev, probability: prob.toString() }));
  }, [calcMethod, formData.rating, formData.projectClosedDate, formData.estimatedRevenue, formData.quotationSent]);

  // Convert DB date -> yyyy-MM-dd for <input type="date">
  const toDateInput = (d: any) => d ? new Date(d).toISOString().split('T')[0] : '';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500000) { alert('File too large! Max 500KB for database storage.'); e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, attachmentName: file.name, attachmentData: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const openEdit = (deal: any) => {
    setEditingDeal(deal);
    setFormData({
      customerId: deal.customerId,
      openDate: toDateInput(deal.openDate),
      projectStartDate: toDateInput(deal.projectStartDate),
      projectClosedDate: toDateInput(deal.projectClosedDate),
      probability: String(deal.probability),
      estimatedRevenue: String(deal.estimatedRevenue),
      quotationSent: deal.quotationSent,
      rating: deal.rating,
      description: deal.description || '',
      poNumber: deal.poNumber || '',
      attachmentName: deal.attachmentName || '',
      attachmentData: deal.attachmentData || '',
    });
    setSelectedDeal(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, probability: parseInt(formData.probability) || 0, estimatedRevenue: parseFloat(formData.estimatedRevenue) || 0 };
    if (editingDeal) {
      const res = await fetch(`/api/deals/${editingDeal.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) {
        const updated = await res.json();
        setDeals(deals.map(d => d.id === updated.id ? updated : d));
      } else { alert('Failed to update deal.'); return; }
    } else {
      const res = await fetch('/api/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) setDeals([await res.json(), ...deals]); else { alert('Failed to save deal.'); return; }
    }
    setShowForm(false);
    setEditingDeal(null);
    setFormData({ customerId: '', openDate: '', projectStartDate: '', projectClosedDate: '', probability: '50', estimatedRevenue: '', quotationSent: false, rating: 'WARM', description: '', poNumber: '', attachmentName: '', attachmentData: '' });
    setCalcMethod('BLENDED');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this deal?')) return;
    const res = await fetch(`/api/deals/${id}`, { method: 'DELETE' });
    if (res.ok) { setDeals(deals.filter(d => d.id !== id)); setSelectedDeal(null); }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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

  // Duration = Project Closed - Project Start, in days
  const calculateDuration = (start: string, end: string | null) => {
    if (!end) return 'Ongoing';
    const diffDays = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24));
    return `${Math.abs(diffDays)} days`;
  };

  const totalPipeline = deals.reduce((sum, d) => sum + Number(d.estimatedRevenue || 0), 0);
  const weightedRevenue = deals.reduce((sum, d) => sum + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);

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
          <h1 className="text-2xl font-bold text-slate-900">Deals & Opportunities</h1>
          <p className="text-slate-500 text-sm mt-1">Track your pipeline, manage probabilities, and close more deals.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/templates/deals_template.xls" download="deals_template.xls" className="px-4 py-2 bg-slate-200 text-slate-800 rounded-lg text-sm font-medium hover:bg-slate-300 transition flex items-center gap-2">📄 Template</a>
          <a href="/api/deals/export" download="deals.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition flex items-center gap-2">📥 Export</a>
          <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition flex items-center gap-2 cursor-pointer">📤 Import<input type="file" accept=".csv" className="hidden" onChange={handleImport} /></label>
          <button onClick={() => { setEditingDeal(null); setShowForm(!showForm); }} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New Deal</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">💼</div>
          <div><p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Pipeline</p><p className="text-xl font-bold text-slate-900">RM {totalPipeline.toLocaleString()}</p></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center gap-4 bg-emerald-50/30">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">💰</div>
          <div><p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Weighted Revenue</p><p className="text-xl font-bold text-emerald-900">RM {Math.round(weightedRevenue).toLocaleString()}</p></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center text-violet-600">📊</div>
          <div><p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Deals</p><p className="text-xl font-bold text-slate-900">{deals.filter(d => !d.projectClosedDate).length}</p></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">🎯</div>
          <div><p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Avg Probability</p><p className="text-xl font-bold text-slate-900">{deals.length > 0 ? Math.round(deals.reduce((sum, d) => sum + Number(d.probability || 0), 0) / deals.length) : 0}%</p></div>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
            {editingDeal ? 'Edit Deal' : 'Add New Deal'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">⚡ Probability Calculation Method</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {[{ id: 'BLENDED', label: '⚡ Smart (Blended)' }, { id: 'RATING', label: 'By Rating' }, { id: 'TIME', label: 'By Days to Close' }, { id: 'SIZE', label: 'By Deal Size' }, { id: 'MANUAL', label: 'Manual Entry' }].map(method => (
                  <button key={method.id} type="button" onClick={() => setCalcMethod(method.id)} className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${calcMethod === method.id ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'}`}>{method.label}</button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</label>
              <select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.customerId} onChange={e => setFormData({...formData, customerId: e.target.value})}>
                <option value="">Select a customer...</option>
                {customers.map((c: any) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">PO Number</label><input type="text" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.poNumber} onChange={e => setFormData({...formData, poNumber: e.target.value})} placeholder="e.g. PO-2024-001" /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Open Date</label><input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.openDate} onChange={e => setFormData({...formData, openDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Project Start</label><input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.projectStartDate} onChange={e => setFormData({...formData, projectStartDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Project Closed Date</label><input type="date" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.projectClosedDate} onChange={e => setFormData({...formData, projectClosedDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Rating</label>
              <select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.rating} onChange={e => setFormData({...formData, rating: e.target.value})}>
                <option value="HOT">🔥 HOT</option><option value="WARM">⚠️ WARM</option><option value="COLD">❄️ COLD</option>
              </select>
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Probability (%) {calcMethod !== 'MANUAL' && <span className="text-blue-600 normal-case">🔒 auto</span>}</label>
              <input type="number" min="0" max="100" required readOnly={calcMethod !== 'MANUAL'} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm ${calcMethod !== 'MANUAL' ? 'bg-slate-100 font-bold' : ''}`} value={formData.probability} onChange={e => setFormData({...formData, probability: e.target.value})} />
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Est. Revenue (RM)</label><input type="number" min="0" step="0.01" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.estimatedRevenue} onChange={e => setFormData({...formData, estimatedRevenue: e.target.value})} /></div>
            <div className="space-y-1.5 flex items-end pb-1"><label className="flex items-center gap-3 cursor-pointer select-none p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition w-full"><input type="checkbox" className="w-5 h-5 text-blue-600 rounded border-slate-300" checked={formData.quotationSent} onChange={e => setFormData({...formData, quotationSent: e.target.checked})} /><span className="text-sm font-medium text-slate-700">Quotation has been sent</span></label></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Attachment (Max 500KB)</label>
              <input type="file" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" onChange={handleFileChange} />
              {formData.attachmentName && <p className="text-xs text-emerald-600 mt-1">✅ {formData.attachmentName}</p>}
            </div>
            <div className="space-y-1.5 md:col-span-2"><label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Description & Notes</label><textarea placeholder="Add any relevant notes, project scope, or next steps..." className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm resize-none" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100 mt-2">
              <button type="button" onClick={() => { setShowForm(false); setEditingDeal(null); }} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition">Cancel</button>
              <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition shadow-sm shadow-blue-200">{editingDeal ? '💾 Update Deal' : '💾 Save Deal'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">PO #</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Duration</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Probability</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Est. Revenue</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-emerald-700 uppercase bg-emerald-50/50">Weighted</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Quotation</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">File</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Rating</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {deals.length === 0 ? (
                <tr><td colSpan={9} className="px-6 py-12 text-center text-slate-500">No deals found. Click "New Deal" to add your first opportunity.</td></tr>
              ) : (
                deals.map((deal) => {
                  const weightedRev = (Number(deal.probability || 0) / 100) * Number(deal.estimatedRevenue || 0);
                  return (
                    <tr key={deal.id} className="hover:bg-blue-50 transition-colors cursor-pointer" onClick={() => setSelectedDeal(deal)}>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="text-sm font-semibold text-slate-900">{deal.customer?.companyName || 'Unknown'}</div>{deal.description && <div className="text-xs text-slate-500 mt-0.5 truncate max-w-[200px]">{deal.description}</div>}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 font-medium">{deal.poNumber || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{calculateDuration(deal.projectStartDate, deal.projectClosedDate)}</td>
                      <td className="px-6 py-4 whitespace-nowrap"><div className="flex items-center gap-2"><div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden"><div className={`h-1.5 rounded-full ${deal.probability >= 70 ? 'bg-emerald-500' : deal.probability >= 40 ? 'bg-amber-500' : 'bg-slate-400'}`} style={{ width: `${deal.probability}%` }}></div></div><span className="text-xs font-semibold text-slate-700 w-8">{deal.probability}%</span></div></td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">RM {Number(deal.estimatedRevenue).toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-emerald-700 bg-emerald-50/30">RM {Math.round(weightedRev).toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap">{deal.quotationSent ? <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">✅ Sent</span> : <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">⏳ Pending</span>}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{deal.attachmentName ? <a href={deal.attachmentData} download={deal.attachmentName} onClick={(e) => e.stopPropagation()} className="text-blue-600 hover:underline flex items-center gap-1">📎 {deal.attachmentName.length > 15 ? deal.attachmentName.substring(0, 15) + '...' : deal.attachmentName}</a> : <span className="text-slate-400">-</span>}</td>
                      <td className="px-6 py-4 whitespace-nowrap"><span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${deal.rating === 'HOT' ? 'bg-rose-50 text-rose-700 border-rose-200' : deal.rating === 'WARM' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>{deal.rating === 'HOT' && '🔥 '}{deal.rating === 'WARM' && '⚠️ '}{deal.rating === 'COLD' && '❄️ '}{deal.rating}</span></td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 📋 DEAL DETAIL MODAL */}
      {selectedDeal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full my-8">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">{selectedDeal.rating === 'HOT' && '🔥'}{selectedDeal.rating === 'WARM' && '⚠️'}{selectedDeal.rating === 'COLD' && '❄️'}{selectedDeal.customer?.companyName || 'Unknown'}</h2>
                <p className="text-sm text-slate-500 mt-1">Deal Details</p>
              </div>
              <button onClick={() => setSelectedDeal(null)} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition">✕</button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricBox label="Probability" value={`${selectedDeal.probability}%`} color="text-blue-600" />
                <MetricBox label="Est. Revenue" value={`RM ${Number(selectedDeal.estimatedRevenue).toLocaleString()}`} color="text-emerald-600" />
                <MetricBox label="Weighted" value={`RM ${Math.round((Number(selectedDeal.probability)/100)*Number(selectedDeal.estimatedRevenue)).toLocaleString()}`} color="text-emerald-700" />
                <MetricBox label="Rating" value={selectedDeal.rating} color={selectedDeal.rating === 'HOT' ? 'text-rose-600' : selectedDeal.rating === 'WARM' ? 'text-amber-600' : 'text-slate-600'} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailRow label="PO Number" value={selectedDeal.poNumber || 'Not set'} />
                <DetailRow label="Quotation" value={selectedDeal.quotationSent ? '✅ Sent' : '⏳ Pending'} />
                <DetailRow label="Open Date" value={new Date(selectedDeal.openDate).toLocaleDateString()} />
                <DetailRow label="Project Start" value={new Date(selectedDeal.projectStartDate).toLocaleDateString()} />
                <DetailRow label="Project Closed" value={selectedDeal.projectClosedDate ? new Date(selectedDeal.projectClosedDate).toLocaleDateString() : 'Not closed yet'} />
                <DetailRow label="Duration (Closed − Start)" value={calculateDuration(selectedDeal.projectStartDate, selectedDeal.projectClosedDate)} />
              </div>

              {selectedDeal.description && (
                <div><h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Description</h4><p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-200">{selectedDeal.description}</p></div>
              )}

              {/* 📎 Attachment */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Attachment</h4>
                {selectedDeal.attachmentName ? (
                  <a href={selectedDeal.attachmentData} download={selectedDeal.attachmentName} className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl">📎</div>
                    <div className="flex-1"><p className="font-semibold text-blue-900">{selectedDeal.attachmentName}</p><p className="text-xs text-blue-600">Click to download</p></div>
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">Download</button>
                  </a>
                ) : (
                  <p className="text-sm text-slate-400 bg-slate-50 border border-dashed border-slate-300 rounded-lg p-4">No file attached. Click <strong>Edit</strong> to upload one.</p>
                )}
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-slate-200 p-6 flex justify-between">
              <button onClick={() => handleDelete(selectedDeal.id)} className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition">🗑️ Delete Deal</button>
              <div className="flex gap-3">
                <button onClick={() => openEdit(selectedDeal)} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition">✏️ Edit</button>
                <button onClick={() => setSelectedDeal(null)} className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-lg text-sm font-semibold hover:bg-slate-300 transition">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (<div className="bg-slate-50 rounded-lg p-3 border border-slate-200"><p className="text-xs text-slate-500 font-semibold uppercase">{label}</p><p className={`text-lg font-bold ${color} mt-1`}>{value}</p></div>);
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (<div className="flex justify-between items-center py-2 border-b border-slate-100"><span className="text-xs font-semibold text-slate-500 uppercase">{label}</span><span className="text-sm font-medium text-slate-900">{value}</span></div>);
}
