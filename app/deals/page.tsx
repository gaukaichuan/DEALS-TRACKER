'use client';
import { useState, useEffect } from 'react';

export default function DealsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDeal, setSelectedDeal] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalStatus, setOriginalStatus] = useState('OPEN');

  const todayStr = new Date().toISOString().split('T')[0];

  const defaultForm = {
    customerId: '', openDate: todayStr, projectStartDate: '', projectClosedDate: '',
    projectDuration: '', probability: '5', estimatedRevenue: '', quotationSent: false, tender: false,
    agent: '', partner: '', description: '',
    quotationNo: '', attachmentPath: '',
    status: 'OPEN', reason: '', improvement: ''
  };

  const [formData, setFormData] = useState(defaultForm);

  useEffect(() => {
    Promise.all([fetch('/api/deals').then(res => res.json()), fetch('/api/customers').then(res => res.json())])
      .then(([dealsData, customersData]) => {
        setDeals(Array.isArray(dealsData) ? dealsData : []);
        setCustomers(Array.isArray(customersData) ? customersData : []);
        setIsLoading(false);
      })
      .catch(console.error);
  }, []);

  const generateQuotationNo = () => {
    const year = new Date().getFullYear();
    const prefix = `QT-${year}-`;
    const existing = deals.filter(d => d.quotationNo?.startsWith(prefix));
    const nextNum = existing.length + 1;
    return `${prefix}${String(nextNum).padStart(3, '0')}`;
  };

  const toDateInput = (d: any) => d ? new Date(d).toISOString().split('T')[0] : '';

  const openEdit = (deal: any) => {
    setEditingId(deal.id);
    setOriginalStatus(deal.status || 'OPEN');
    setFormData({
      customerId: deal.customerId,
      openDate: toDateInput(deal.openDate),
      projectStartDate: toDateInput(deal.projectStartDate),
      projectClosedDate: toDateInput(deal.projectClosedDate),
      projectDuration: deal.projectDuration || '',
      probability: String(deal.probability),
      estimatedRevenue: String(deal.estimatedRevenue),
      quotationSent: deal.quotationSent,
      tender: deal.tender || false,
      agent: deal.agent || '',
      partner: deal.partner || '',
      description: deal.description || '',
      quotationNo: deal.quotationNo || '',
      attachmentPath: deal.attachmentPath || '',
      status: deal.status || 'OPEN',
      reason: deal.reason || '',
      improvement: deal.improvement || '',
    });
    setSelectedDeal(null); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNew = () => {
    setEditingId(null);
    setOriginalStatus('OPEN');
    setFormData({ ...defaultForm, quotationNo: generateQuotationNo() });
    setSelectedDeal(null); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if ((formData.status === 'LOST' || formData.status === 'CANCEL') && (!formData.reason || !formData.improvement)) {
      alert('⚠️ Please fill in both "Reason" and "Improvement" for Lost/Cancelled deals.');
      return;
    }

    const payload = { ...formData, probability: parseInt(formData.probability) || 0, estimatedRevenue: parseFloat(formData.estimatedRevenue) || 0 };
    
    if (formData.status === 'OPEN' || formData.status === 'WON') {
      payload.reason = '';
      payload.improvement = '';
    }

    if (editingId) {
      const res = await fetch(`/api/deals/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) { 
        const u = await res.json(); 
        setDeals(deals.map(d => d.id === u.id ? u : d));
        if (u.autoOrderCreated) alert('✅ Deal WON! An Order has been auto-created.');
        else if (u.autoOrderUpdated) alert('✅ Deal WON! The linked Order has been updated.');
      } else { alert('Failed to update deal.'); return; }
    } else {
      const res = await fetch('/api/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) {
        const newDeal = await res.json();
        setDeals([newDeal, ...deals]);
        if (newDeal.autoOrderCreated) alert('✅ Deal WON! An Order has been auto-created.');
      } else { alert('Failed to save deal.'); return; }
    }
    setShowForm(false); setEditingId(null);
    setFormData(defaultForm);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this deal?')) return;
    const res = await fetch(`/api/deals/${id}`, { method: 'DELETE' });
    if (res.ok) { setDeals(deals.filter(d => d.id !== id)); setSelectedDeal(null); }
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

  const totalPipeline = deals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
  const weightedRevenue = deals.reduce((s, d) => s + ((Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0)), 0);

  if (isLoading) return (<div className="flex flex-col items-center justify-center h-64 gap-3"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="text-sm text-slate-500">Loading...</p></div>);

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      OPEN: 'bg-blue-50 text-blue-700 border-blue-200',
      WON: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      LOST: 'bg-rose-50 text-rose-700 border-rose-200',
      CANCEL: 'bg-slate-100 text-slate-600 border-slate-300',
    };
    return styles[status] || styles.OPEN;
  };

  const handleStatusChange = (val: string) => {
    const newData = { ...formData, status: val };
    if (val === 'LOST') {
      newData.probability = '0';
    }
    setFormData(newData);
  };

  const handleProbabilityChange = (val: string) => {
    const newData = { ...formData, probability: val };
    if (val === '100') {
      newData.status = 'WON';
      newData.reason = '';
      newData.improvement = '';
    } else if (val === '0') {
      newData.status = 'LOST';
    }
    setFormData(newData);
  };

  const isWonDeal = formData.probability === '100';
  const isLostDeal = formData.probability === '0';
  const isReadOnly = Boolean(editingId && originalStatus === 'LOST');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Deals & Opportunities</h1>
          <p className="text-slate-500 text-sm mt-1">Track your pipeline and manage deal probabilities.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/deals/export" download="deals.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition">📥 Export</a>
          <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition cursor-pointer">📤 Import<input type="file" accept=".csv" className="hidden" onChange={handleImport} /></label>
          <button onClick={openNew} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New Deal</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">💼</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Total Pipeline</p><p className="text-xl font-bold text-slate-900">RM {totalPipeline.toLocaleString()}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center gap-4 bg-emerald-50/30"><div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">💰</div><div><p className="text-xs font-semibold text-emerald-700 uppercase">Weighted Revenue</p><p className="text-xl font-bold text-emerald-900">RM {Math.round(weightedRevenue).toLocaleString()}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center text-violet-600">📊</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Active Deals</p><p className="text-xl font-bold text-slate-900">{deals.filter(d => !d.projectClosedDate && d.status === 'OPEN').length}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">🎯</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Avg Probability</p><p className="text-xl font-bold text-slate-900">{deals.length ? Math.round(deals.reduce((s, d) => s + Number(d.probability || 0), 0) / deals.length) : 0}%</p></div></div>
      </div>

      {showForm && (
        <div className={`bg-white rounded-xl border shadow-lg p-6 ${isReadOnly ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
              {editingId ? 'Edit Deal' : 'Add New Deal'}
            </h2>
            {isReadOnly && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-300">🔒 READ-ONLY (Archived Lost Deal)</span>
            )}
          </div>

          {isReadOnly && (
            <div className="mb-4 p-3 bg-rose-100 border border-rose-300 rounded-lg flex items-start gap-3">
              <span className="text-xl">🔒</span>
              <div>
                <p className="text-sm font-semibold text-rose-900">This deal is marked as LOST and is locked for editing.</p>
                <p className="text-xs text-rose-700 mt-1">Lost deals are archived as-is to preserve historical accuracy. Contact an admin if changes are needed.</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div className="md:col-span-2 p-4 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap items-center gap-4">
              <label className="text-xs font-bold text-slate-700 uppercase">Deal Status:</label>
              <select 
                disabled={isReadOnly}
                className={`border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold bg-white ${isReadOnly ? 'opacity-60 cursor-not-allowed' : ''}`} 
                value={formData.status} 
                onChange={e => handleStatusChange(e.target.value)}
              >
                <option value="OPEN">🔵 Open</option>
                <option value="WON">🟢 Won</option>
                <option value="LOST">🔴 Lost (auto 0%)</option>
                <option value="CANCEL">⚪ Cancel</option>
              </select>
              {(formData.status === 'LOST' || formData.status === 'CANCEL') && !isReadOnly && (
                <span className="text-xs text-rose-600 font-medium ml-2">⚠️ Reason & Improvement required below</span>
              )}
            </div>

            <div className="md:col-span-2 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Project Start Date *</label>
                  <input type="date" required disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white ${isReadOnly ? 'opacity-60 cursor-not-allowed' : ''}`} value={formData.projectStartDate} onChange={e => setFormData({...formData, projectStartDate: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Deal Closed Date</label>
                  <input type="date" disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white ${isReadOnly ? 'opacity-60 cursor-not-allowed' : ''}`} value={formData.projectClosedDate} onChange={e => setFormData({...formData, projectClosedDate: e.target.value})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Project Duration <span className="text-slate-400 normal-case">(free text)</span></label>
                  <input type="text" disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white ${isReadOnly ? 'opacity-60 cursor-not-allowed' : ''}`} value={formData.projectDuration} onChange={e => setFormData({...formData, projectDuration: e.target.value})} placeholder="e.g. 3 months, 90 days, Q1 2027" />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-slate-200 text-xs text-slate-500">
                <span>📅 Deal Start: <strong className="text-slate-700">{formData.openDate || todayStr}</strong></span>
                <span>🕐 Last Mutation: <strong className="text-slate-700">{editingId ? 'Auto-updates on save' : 'Will be set on save'}</strong></span>
              </div>
            </div>

            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Customer *</label>
              <select required disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : 'bg-white'}`} value={formData.customerId} onChange={e => setFormData({...formData, customerId: e.target.value})}>
                <option value="">Select...</option>{customers.map((c: any) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 uppercase">Quotation No <span className="text-slate-400 normal-case">(auto, editable)</span></label>
              <input type="text" disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''}`} value={formData.quotationNo} onChange={e => setFormData({...formData, quotationNo: e.target.value})} placeholder="e.g. QT-2026-001" />
            </div>

            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Agent <span className="text-slate-400 normal-case">(optional)</span></label>
              <select disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''}`} value={formData.agent} onChange={e => setFormData({...formData, agent: e.target.value})}>
                <option value="">Select agent...</option>
                {customers.map((c: any) => <option key={c.id} value={c.companyName}>{c.companyName}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Partner <span className="text-slate-400 normal-case">(optional)</span></label>
              <select disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''}`} value={formData.partner} onChange={e => setFormData({...formData, partner: e.target.value})}>
                <option value="">Select partner...</option>
                {customers.map((c: any) => <option key={c.id} value={c.companyName}>{c.companyName}</option>)}
              </select>
            </div>

            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Probability / Stage</label>
              <select required disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-bold ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''}`} value={formData.probability} onChange={e => handleProbabilityChange(e.target.value)}>
                <option value="0">0% - ❌ Deal Lost (locks record)</option>
                <option value="5">5% - Received pre-screening / RFI</option>
                <option value="10">10% - Market survey</option>
                <option value="25">25% - RFQ / tender (ITB)</option>
                <option value="50">50% - Technical clarification</option>
                <option value="75">75% - Techno-com</option>
                <option value="90">90% - Commercial negotiation</option>
                <option value="100">100% - 🏆 Deal Won (auto-create Order)</option>
              </select>
            </div>

            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Est. Revenue (RM)</label><input type="number" min="0" step="0.01" required disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''}`} value={formData.estimatedRevenue} onChange={e => setFormData({...formData, estimatedRevenue: e.target.value})} /></div>

            <div className="space-y-1.5 flex items-end"><label className={`flex items-center gap-3 cursor-pointer p-3 border border-slate-200 rounded-lg w-full transition ${isReadOnly ? 'opacity-60 cursor-not-allowed' : 'hover:bg-slate-50'}`}>
              <input type="checkbox" className="w-5 h-5" disabled={isReadOnly} checked={formData.quotationSent} onChange={e => setFormData({...formData, quotationSent: e.target.checked})} />
              <span className="text-sm font-medium text-slate-700">Quotation Sent</span>
            </label></div>
            <div className="space-y-1.5 flex items-end md:col-span-2"><label className={`flex items-center gap-3 cursor-pointer p-3 border border-amber-200 bg-amber-50/50 rounded-lg w-full transition ${isReadOnly ? 'opacity-60 cursor-not-allowed' : 'hover:bg-amber-50'}`}>
              <input type="checkbox" className="w-5 h-5" disabled={isReadOnly} checked={formData.tender} onChange={e => setFormData({...formData, tender: e.target.checked})} />
              <span className="text-sm font-medium text-amber-900">🏛️ Tender</span>
            </label></div>

            {isWonDeal && !isReadOnly && (
              <div className="md:col-span-2 p-4 bg-emerald-50 rounded-lg border-2 border-emerald-400 flex items-start gap-3">
                <span className="text-2xl">🏆</span>
                <div>
                  <h3 className="text-sm font-bold text-emerald-900">Deal Won — Auto-Order Creation</h3>
                  <p className="text-xs text-emerald-800 mt-1">Status will auto-set to <strong>WON</strong>. On save, all deal details will be copied to a new <strong>Order</strong> record.</p>
                </div>
              </div>
            )}

            {isLostDeal && !isReadOnly && (
              <div className="md:col-span-2 p-4 bg-rose-50 rounded-lg border-2 border-rose-400 flex items-start gap-3">
                <span className="text-2xl">❌</span>
                <div>
                  <h3 className="text-sm font-bold text-rose-900">Deal Lost — Record will lock AFTER save</h3>
                  <p className="text-xs text-rose-800 mt-1">Status is <strong>LOST</strong> (0%). Fill in <strong>Reason</strong> and <strong>Improvement</strong> below. Once saved, this deal becomes permanently read-only.</p>
                </div>
              </div>
            )}

            {(formData.status === 'LOST' || formData.status === 'CANCEL') && (
              <div className="md:col-span-2 p-4 bg-rose-50 rounded-lg border border-rose-200 space-y-4">
                <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2">
                  ⚠️ Required for {formData.status} Deals
                  {isReadOnly && <span className="text-xs font-normal text-rose-600 ml-2">(archived — cannot be changed)</span>}
                </h3>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-rose-800 uppercase">Reason for Loss/Cancellation *</label>
                  <textarea 
                    required={!isReadOnly} 
                    disabled={isReadOnly}
                    className={`w-full border border-rose-300 rounded-lg px-3 py-2.5 text-sm bg-white ${isReadOnly ? 'opacity-80 cursor-not-allowed' : ''}`} 
                    rows={2} 
                    value={formData.reason} 
                    onChange={e => setFormData({...formData, reason: e.target.value})} 
                    placeholder="Why did we lose this deal?" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-rose-800 uppercase">Improvement / Next Steps *</label>
                  <textarea 
                    required={!isReadOnly} 
                    disabled={isReadOnly}
                    className={`w-full border border-rose-300 rounded-lg px-3 py-2.5 text-sm bg-white ${isReadOnly ? 'opacity-80 cursor-not-allowed' : ''}`} 
                    rows={2} 
                    value={formData.improvement} 
                    onChange={e => setFormData({...formData, improvement: e.target.value})} 
                    placeholder="What can we do better next time?" 
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5 md:col-span-2"><label className="text-xs font-semibold text-slate-500 uppercase">Attachment Path (URL or File Path)</label><input type="text" disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''}`} value={formData.attachmentPath} onChange={e => setFormData({...formData, attachmentPath: e.target.value})} placeholder="e.g. https://drive.google.com/... or C:\Files\doc.pdf" /></div>

            <div className="space-y-1.5 md:col-span-2"><label className="text-xs font-semibold text-slate-500 uppercase">Description</label><textarea disabled={isReadOnly} className={`w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm resize-none ${isReadOnly ? 'opacity-60 cursor-not-allowed bg-slate-100' : ''}`} rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>

            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50">Close</button>
              {!isReadOnly && (
                <button type="submit" className={`px-6 py-2.5 rounded-lg text-sm font-semibold text-white ${isWonDeal ? 'bg-emerald-600 hover:bg-emerald-700' : isLostDeal ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                  {isWonDeal ? '🏆 Save as WON & Create Order' : isLostDeal ? '❌ Save as LOST (will lock)' : editingId ? '💾 Update Deal' : '💾 Save Deal'}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Customer</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Quotation #</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Probability</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Duration</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Est. Revenue</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-emerald-700 uppercase bg-emerald-50/50">Weighted</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Tender</th>
            </tr></thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {deals.length === 0 ? (<tr><td colSpan={8} className="px-6 py-12 text-center text-slate-500">No deals found.</td></tr>) : (
                deals.map((deal) => {
                  const weightedRev = (Number(deal.probability || 0) / 100) * Number(deal.estimatedRevenue || 0);
                  return (
                    <tr key={deal.id} className="hover:bg-blue-50 cursor-pointer" onClick={() => setSelectedDeal(deal)}>
                      <td className="px-6 py-4"><div className="text-sm font-semibold text-slate-900">{deal.customer?.companyName || 'Unknown'}</div>{deal.description && <div className="text-xs text-slate-500 truncate max-w-[200px]">{deal.description}</div>}</td>
                      <td className="px-6 py-4 text-sm text-slate-600 font-medium font-mono">{deal.quotationNo || '-'}</td>
                      <td className="px-6 py-4"><span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusBadge(deal.status)}`}>{deal.status}</span></td>
                      <td className="px-6 py-4"><div className="flex items-center gap-2"><div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden"><div className={`h-1.5 rounded-full ${deal.probability >= 90 ? 'bg-emerald-500' : deal.probability >= 50 ? 'bg-amber-500' : deal.probability === 0 ? 'bg-rose-500' : 'bg-slate-400'}`} style={{ width: `${deal.probability}%` }}></div></div><span className="text-xs font-semibold text-slate-700 w-8">{deal.probability}%</span></div></td>
                      <td className="px-6 py-4 text-sm text-slate-600">{deal.projectDuration || '-'}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900">RM {Number(deal.estimatedRevenue).toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm font-bold text-emerald-700 bg-emerald-50/30">RM {Math.round(weightedRev).toLocaleString()}</td>
                      <td className="px-6 py-4">{deal.tender ? <span className="px-2 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">🏛️ Tender</span> : <span className="text-slate-400">-</span>}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL - Fixed layout with pinned header/footer */}
      {selectedDeal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col">
            {/* Pinned Header */}
            <div className="shrink-0 border-b border-slate-200 p-6 flex justify-between items-start bg-white rounded-t-2xl">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3 flex-wrap">
                  {selectedDeal.customer?.companyName || 'Unknown'}
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusBadge(selectedDeal.status)}`}>{selectedDeal.status}</span>
                </h2>
                <p className="text-sm text-slate-500 mt-1">Deal Details</p>
              </div>
              <button onClick={() => setSelectedDeal(null)} className="w-10 h-10 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600">✕</button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricBox label="Probability" value={`${selectedDeal.probability}%`} color="text-blue-600" />
                <MetricBox label="Est. Revenue" value={`RM ${Number(selectedDeal.estimatedRevenue).toLocaleString()}`} color="text-emerald-600" />
                <MetricBox label="Weighted" value={`RM ${Math.round((Number(selectedDeal.probability)/100)*Number(selectedDeal.estimatedRevenue)).toLocaleString()}`} color="text-emerald-700" />
                <MetricBox label="Duration" value={selectedDeal.projectDuration || '-'} color="text-slate-700" />
              </div>

              {(selectedDeal.status === 'LOST' || selectedDeal.status === 'CANCEL') && (
                <div className="p-4 bg-rose-50 rounded-lg border border-rose-200 space-y-3">
                  <h4 className="text-xs font-bold text-rose-900 uppercase">Post-Mortem Analysis</h4>
                  <div><span className="text-xs font-semibold text-rose-800 uppercase block mb-1">Reason:</span><p className="text-sm text-slate-800 bg-white p-2 rounded border border-rose-100">{selectedDeal.reason || 'Not provided'}</p></div>
                  <div><span className="text-xs font-semibold text-rose-800 uppercase block mb-1">Improvement:</span><p className="text-sm text-slate-800 bg-white p-2 rounded border border-rose-100">{selectedDeal.improvement || 'Not provided'}</p></div>
                </div>
              )}

              {selectedDeal.status === 'WON' && (
                <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                  <h4 className="text-xs font-bold text-emerald-900 uppercase mb-2">🏆 Order Auto-Created</h4>
                  <p className="text-sm text-emerald-800">This deal has been automatically copied to the <strong>Orders</strong> module.</p>
                </div>
              )}

              {selectedDeal.status === 'LOST' && (
                <div className="p-4 bg-rose-50 rounded-lg border border-rose-200">
                  <h4 className="text-xs font-bold text-rose-900 uppercase mb-2">🔒 Archived (Read-Only)</h4>
                  <p className="text-sm text-rose-800">This deal is locked and cannot be edited. Historical record preserved.</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
                <DetailRow label="Quotation No" value={selectedDeal.quotationNo || 'Not set'} />
                <DetailRow label="Tender" value={selectedDeal.tender ? '🏛️ Yes' : 'No'} />
                <DetailRow label="Agent" value={selectedDeal.agent || '-'} />
                <DetailRow label="Partner" value={selectedDeal.partner || '-'} />
                <DetailRow label="Quotation Sent" value={selectedDeal.quotationSent ? '✅ Sent' : '⏳ Pending'} />
                <DetailRow label="Attachment" value={selectedDeal.attachmentPath ? <a href={selectedDeal.attachmentPath} target="_blank" className="text-blue-600 hover:underline">View File ↗</a> : '-'} />
                <DetailRow label="Deal Start (Opened)" value={new Date(selectedDeal.openDate).toLocaleDateString()} />
                <DetailRow label="Project Start" value={new Date(selectedDeal.projectStartDate).toLocaleDateString()} />
                <DetailRow label="Deal Closed Date" value={selectedDeal.projectClosedDate ? new Date(selectedDeal.projectClosedDate).toLocaleDateString() : 'Not closed yet'} />
                <DetailRow label="Last Mutation Date" value={selectedDeal.lastMutationDate ? new Date(selectedDeal.lastMutationDate).toLocaleString() : '-'} />
              </div>

              {selectedDeal.description && <div><h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Description</h4><p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-200">{selectedDeal.description}</p></div>}

              <div><h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Attachment</h4>{selectedDeal.attachmentPath ? (<a href={selectedDeal.attachmentPath} target="_blank" className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"><div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl">📎</div><div className="flex-1"><p className="font-semibold text-blue-900 break-all">{selectedDeal.attachmentPath}</p><p className="text-xs text-blue-600">Click to open ↗</p></div></a>) : (<p className="text-sm text-slate-400 bg-slate-50 border border-dashed border-slate-300 rounded-lg p-4">No file attached.</p>)}</div>
            </div>

            {/* Pinned Footer */}
            <div className="shrink-0 border-t border-slate-200 p-6 flex justify-between bg-white rounded-b-2xl">
              <button onClick={() => handleDelete(selectedDeal.id)} className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700">🗑️ Delete Deal</button>
              <div className="flex gap-3">
                {selectedDeal.status !== 'LOST' ? (
                  <button onClick={() => openEdit(selectedDeal)} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">✏️ Edit Status/Details</button>
                ) : (
                  <span className="px-5 py-2.5 bg-slate-300 text-slate-500 rounded-lg text-sm font-semibold cursor-not-allowed">🔒 Locked</span>
                )}
                <button onClick={() => setSelectedDeal(null)} className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-lg text-sm font-semibold hover:bg-slate-300">Close</button>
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
function DetailRow({ label, value }: { label: string; value: any }) {
  return (<div className="flex justify-between items-center py-2 border-b border-slate-100"><span className="text-xs font-semibold text-slate-500 uppercase">{label}</span><span className="text-sm font-medium text-slate-900 text-right max-w-[60%]">{value}</span></div>);
}
