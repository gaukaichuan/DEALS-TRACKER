'use client';
import { useState, useEffect } from 'react';

// ---- Element-Based Probability Formula ----
function calcElementProb(data: any): number {
  let p = 0;
  if (data.rating === 'HOT') p += 50;
  else if (data.rating === 'WARM') p += 30;
  else p += 10; // COLD
  if (data.contacted) p += 10;
  if (data.quotationSent) p += 10;
  if (data.poNumber && String(data.poNumber).trim() !== '') p += 15;
  if (data.attachmentName && String(data.attachmentName).trim() !== '') p += 10;
  return Math.min(95, p);
}

export default function DealsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDeal, setSelectedDeal] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recalcing, setRecalcing] = useState(false);

  const [formData, setFormData] = useState({
    customerId: '', openDate: '', projectClosedDate: '',
    probability: '10', estimatedRevenue: '', quotationSent: false, contacted: false, rating: 'COLD', description: '',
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

  useEffect(() => {
    const p = calcElementProb(formData);
    if (formData.probability !== String(p)) setFormData(prev => ({ ...prev, probability: String(p) }));
  }, [formData.rating, formData.quotationSent, formData.contacted, formData.poNumber, formData.attachmentName]);

  const toDateInput = (d: any) => d ? new Date(d).toISOString().split('T')[0] : '';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500000) { alert('File too large! Max 500KB.'); e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, attachmentName: file.name, attachmentData: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const openEdit = (deal: any) => {
    setEditingId(deal.id);
    setFormData({
      customerId: deal.customerId, openDate: toDateInput(deal.openDate), projectClosedDate: toDateInput(deal.projectClosedDate),
      probability: String(deal.probability), estimatedRevenue: String(deal.estimatedRevenue),
      quotationSent: deal.quotationSent, contacted: deal.contacted || false, rating: deal.rating,
      description: deal.description || '', poNumber: deal.poNumber || '', attachmentName: deal.attachmentName || '', attachmentData: deal.attachmentData || '',
    });
    setSelectedDeal(null); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, probability: calcElementProb(formData), estimatedRevenue: parseFloat(formData.estimatedRevenue) || 0 };
    if (editingId) {
      const res = await fetch(`/api/deals/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) { const u = await res.json(); setDeals(deals.map(d => d.id === u.id ? u : d)); } else { alert('Failed to update deal.'); return; }
    } else {
      const res = await fetch('/api/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) setDeals([await res.json(), ...deals]); else { alert('Failed to save deal.'); return; }
    }
    setShowForm(false); setEditingId(null);
    setFormData({ customerId: '', openDate: '', projectClosedDate: '', probability: '10', estimatedRevenue: '', quotationSent: false, contacted: false, rating: 'COLD', description: '', poNumber: '', attachmentName: '', attachmentData: '' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this deal?')) return;
    const res = await fetch(`/api/deals/${id}`, { method: 'DELETE' });
    if (res.ok) { setDeals(deals.filter(d => d.id !== id)); setSelectedDeal(null); }
  };

  const recalcAll = async () => {
    if (!confirm('Recalculate probability for ALL deals using the element checklist?')) return;
    setRecalcing(true);
    const res = await fetch('/api/settings/apply', { method: 'POST' });
    const r = await res.json();
    setRecalcing(false);
    if (r.success) { alert(`✅ Done! Updated ${r.updated} of ${r.total} deals.`); window.location.reload(); }
    else alert('❌ ' + (r.error || 'Failed'));
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const Papa = (await import('papaparse')).default;
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: async (results) => {
      if (confirm(`Import ${results.data.length} deals?`)) {
        const res = await fetch('/api/deals/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: results.data }) });
        const r = await res.json();
        alert(`✅ Success: ${r.success}\n❌ Failed: ${r.failed}\n${r.errors?.slice(0,5).join('\n') || ''}`);
        window.location.reload();
      }
    }});
  };

  const calculateDuration = (opened: string, closed: string | null) => {
    if (!closed) return 'Ongoing';
    return `${Math.abs(Math.ceil((new Date(closed).getTime() - new Date(opened).getTime()) / 86400000))} days`;
  };

  const totalPipeline = deals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  const weightedRevenue = deals.reduce((s, d) => s + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);

  if (isLoading) return (<div className="flex flex-col items-center justify-center h-64 gap-3"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="text-sm text-slate-500">Loading...</p></div>);

  const liveP = calcElementProb(formData);
  const ratingVal = formData.rating === 'HOT' ? 50 : formData.rating === 'WARM' ? 30 : 10;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Deals & Opportunities</h1>
          <p className="text-slate-500 text-sm mt-1">Probability is auto-calculated based on completed sales elements.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={recalcAll} disabled={recalcing} className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition disabled:opacity-50 flex items-center gap-2">
            {recalcing ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : '⚡'} Recalc All
          </button>
          <a href="/templates/deals_template.xls" download="deals_template.xls" className="px-4 py-2 bg-slate-200 text-slate-800 rounded-lg text-sm font-medium hover:bg-slate-300 transition">📄 Template</a>
          <a href="/api/deals/export" download="deals.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition">📥 Export</a>
          <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition cursor-pointer">📤 Import<input type="file" accept=".csv" className="hidden" onChange={handleImport} /></label>
          <button onClick={() => { setEditingId(null); setShowForm(!showForm); }} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New Deal</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">💼</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Total Pipeline</p><p className="text-xl font-bold text-slate-900">RM {totalPipeline.toLocaleString()}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center gap-4 bg-emerald-50/30"><div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">💰</div><div><p className="text-xs font-semibold text-emerald-700 uppercase">Weighted Revenue</p><p className="text-xl font-bold text-emerald-900">RM {Math.round(weightedRevenue).toLocaleString()}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center text-violet-600">📊</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Active Deals</p><p className="text-xl font-bold text-slate-900">{deals.filter(d => !d.projectClosedDate).length}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">🎯</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Avg Probability</p><p className="text-xl font-bold text-slate-900">{deals.length ? Math.round(deals.reduce((s, d) => s + Number(d.probability || 0), 0) / deals.length) : 0}%</p></div></div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2"><span className="w-1 h-6 bg-blue-600 rounded-full"></span>{editingId ? 'Edit Deal' : 'Add New Deal'}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* 🎯 REDESIGNED Auto-Probability Strip */}
            <div className="md:col-span-2 p-5 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">🎯</span>
                  <div>
                    <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">Auto Probability</p>
                    <p className="text-[11px] text-slate-500">Calculated from completed sales elements</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total</span>
                  <span className="px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-lg font-bold shadow-sm shadow-blue-300">{liveP}%</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Token active label={formData.rating} value={ratingVal} tone="rating" />
                <Token active={!!formData.contacted} label="Contacted" value={10} />
                <Token active={!!formData.quotationSent} label="Quotation" value={10} />
                <Token active={!!formData.poNumber} label="PO Number" value={15} />
                <Token active={!!formData.attachmentName} label="Attachment" value={10} />
              </div>
            </div>

            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Customer</label>
              <select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.customerId} onChange={e => setFormData({...formData, customerId: e.target.value})}>
                <option value="">Select...</option>{customers.map((c: any) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">PO Number</label><input type="text" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.poNumber} onChange={e => setFormData({...formData, poNumber: e.target.value})} placeholder="e.g. PO-2024-001" /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Opened Date</label><input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.openDate} onChange={e => setFormData({...formData, openDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Deal Closed Date</label><input type="date" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.projectClosedDate} onChange={e => setFormData({...formData, projectClosedDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Rating</label>
              <select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.rating} onChange={e => setFormData({...formData, rating: e.target.value})}>
                <option value="HOT">🔥 HOT</option><option value="WARM">⚠️ WARM</option><option value="COLD">❄️ COLD</option>
              </select>
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Probability (%) <span className="text-blue-600 normal-case">🔒 auto</span></label>
              <input type="number" readOnly className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-slate-100 font-bold" value={formData.probability} />
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Est. Revenue (RM)</label><input type="number" min="0" step="0.01" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.estimatedRevenue} onChange={e => setFormData({...formData, estimatedRevenue: e.target.value})} /></div>
            <div className="space-y-1.5 flex items-end"><label className="flex items-center gap-3 cursor-pointer p-3 border border-slate-200 rounded-lg w-full hover:bg-slate-50 transition"><input type="checkbox" className="w-5 h-5" checked={formData.contacted} onChange={e => setFormData({...formData, contacted: e.target.checked})} /><span className="text-sm font-medium text-slate-700">Contacted</span></label></div>
            <div className="space-y-1.5 flex items-end"><label className="flex items-center gap-3 cursor-pointer p-3 border border-slate-200 rounded-lg w-full hover:bg-slate-50 transition"><input type="checkbox" className="w-5 h-5" checked={formData.quotationSent} onChange={e => setFormData({...formData, quotationSent: e.target.checked})} /><span className="text-sm font-medium text-slate-700">Quotation Sent</span></label></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Attachment</label><input type="file" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" onChange={handleFileChange} />{formData.attachmentName && <p className="text-xs text-emerald-600 mt-1">✅ {formData.attachmentName}</p>}</div>
            <div className="space-y-1.5 md:col-span-2"><label className="text-xs font-semibold text-slate-500 uppercase">Description</label><textarea className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm resize-none" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">{editingId ? '💾 Update Deal' : '💾 Save Deal'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Customer</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">PO #</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Duration</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Probability</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Est. Revenue</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-emerald-700 uppercase bg-emerald-50/50">Weighted</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Quotation</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">File</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Rating</th>
            </tr></thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {deals.length === 0 ? (<tr><td colSpan={9} className="px-6 py-12 text-center text-slate-500">No deals found.</td></tr>) : (
                deals.map((deal) => {
                  const weightedRev = (Number(deal.probability || 0) / 100) * Number(deal.estimatedRevenue || 0);
                  return (
                    <tr key={deal.id} className="hover:bg-blue-50 cursor-pointer" onClick={() => setSelectedDeal(deal)}>
                      <td className="px-6 py-4"><div className="text-sm font-semibold text-slate-900">{deal.customer?.companyName || 'Unknown'}</div>{deal.description && <div className="text-xs text-slate-500 truncate max-w-[200px]">{deal.description}</div>}</td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-medium">{deal.poNumber || '-'}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{calculateDuration(deal.openDate, deal.projectClosedDate)}</td>
                      <td className="px-6 py-4"><div className="flex items-center gap-2"><div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden"><div className={`h-1.5 rounded-full ${deal.probability >= 70 ? 'bg-emerald-500' : deal.probability >= 40 ? 'bg-amber-500' : 'bg-slate-400'}`} style={{ width: `${deal.probability}%` }}></div></div><span className="text-xs font-semibold text-slate-700 w-8">{deal.probability}%</span></div></td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900">RM {Number(deal.estimatedRevenue).toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm font-bold text-emerald-700 bg-emerald-50/30">RM {Math.round(weightedRev).toLocaleString()}</td>
                      <td className="px-6 py-4">{deal.quotationSent ? <span className="px-2 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">✅ Sent</span> : <span className="px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">⏳ Pending</span>}</td>
                      <td className="px-6 py-4 text-sm">{deal.attachmentName ? <a href={deal.attachmentData} download={deal.attachmentName} onClick={(e) => e.stopPropagation()} className="text-blue-600 hover:underline">📎 {deal.attachmentName.length > 15 ? deal.attachmentName.substring(0,15)+'...' : deal.attachmentName}</a> : <span className="text-slate-400">-</span>}</td>
                      <td className="px-6 py-4"><span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${deal.rating === 'HOT' ? 'bg-rose-50 text-rose-700 border-rose-200' : deal.rating === 'WARM' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>{deal.rating === 'HOT' && '🔥 '}{deal.rating === 'WARM' && '⚠️ '}{deal.rating === 'COLD' && '❄️ '}{deal.rating}</span></td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL */}
      {selectedDeal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full my-8">
            <div className="border-b border-slate-200 p-6 flex justify-between items-start">
              <div><h2 className="text-2xl font-bold text-slate-900">{selectedDeal.rating === 'HOT' && '🔥'}{selectedDeal.rating === 'WARM' && '⚠️'}{selectedDeal.rating === 'COLD' && '❄️'} {selectedDeal.customer?.companyName || 'Unknown'}</h2><p className="text-sm text-slate-500 mt-1">Deal Details</p></div>
              <button onClick={() => setSelectedDeal(null)} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600">✕</button>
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
                <DetailRow label="Contacted" value={selectedDeal.contacted ? '✅ Yes' : '❌ No'} />
                <DetailRow label="Opened Date" value={new Date(selectedDeal.openDate).toLocaleDateString()} />
                <DetailRow label="Deal Closed Date" value={selectedDeal.projectClosedDate ? new Date(selectedDeal.projectClosedDate).toLocaleDateString() : 'Not closed yet'} />
                <DetailRow label="Duration (Closed − Opened)" value={calculateDuration(selectedDeal.openDate, selectedDeal.projectClosedDate)} />
              </div>
              {selectedDeal.description && <div><h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Description</h4><p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-200">{selectedDeal.description}</p></div>}
              <div><h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Attachment</h4>{selectedDeal.attachmentName ? (<a href={selectedDeal.attachmentData} download={selectedDeal.attachmentName} className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"><div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl">📎</div><div className="flex-1"><p className="font-semibold text-blue-900">{selectedDeal.attachmentName}</p><p className="text-xs text-blue-600">Click to download</p></div><button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold">Download</button></a>) : (<p className="text-sm text-slate-400 bg-slate-50 border border-dashed border-slate-300 rounded-lg p-4">No file attached. Click Edit to upload.</p>)}</div>
            </div>
            <div className="border-t border-slate-200 p-6 flex justify-between">
              <button onClick={() => handleDelete(selectedDeal.id)} className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700">🗑️ Delete Deal</button>
              <div className="flex gap-3"><button onClick={() => openEdit(selectedDeal)} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">✏️ Edit</button><button onClick={() => setSelectedDeal(null)} className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-lg text-sm font-semibold hover:bg-slate-300">Close</button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Token({ active, label, value, tone }: { active: boolean; label: string; value: number; tone?: string }) {
  const activeCls = tone === 'rating' ? 'bg-rose-500 text-white border-rose-600' : 'bg-emerald-500 text-white border-emerald-600';
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${active ? activeCls : 'bg-white text-slate-400 border-slate-200'}`}>
      <span>{active ? '✓' : '○'}</span>
      <span>{label}</span>
      <span className={active ? 'opacity-90' : 'opacity-50'}>+{value}%</span>
    </span>
  );
}

function MetricBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (<div className="bg-slate-50 rounded-lg p-3 border border-slate-200"><p className="text-xs text-slate-500 font-semibold uppercase">{label}</p><p className={`text-lg font-bold ${color} mt-1`}>{value}</p></div>);
}
function DetailRow({ label, value }: { label: string; value: string }) {
  return (<div className="flex justify-between items-center py-2 border-b border-slate-100"><span className="text-xs font-semibold text-slate-500 uppercase">{label}</span><span className="text-sm font-medium text-slate-900">{value}</span></div>);
}
