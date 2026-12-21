'use client';
import { useState, useEffect } from 'react';

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    customerId: '', openDate: '', closedDate: '',
    probability: '100', totalValue: '', description: '',
    orderNumber: '', attachmentName: '', attachmentData: ''
  });

  useEffect(() => {
    Promise.all([fetch('/api/orders').then(res => res.json()), fetch('/api/customers').then(res => res.json())])
      .then(([ordersData, customersData]) => {
        setOrders(Array.isArray(ordersData) ? ordersData : []);
        setCustomers(Array.isArray(customersData) ? customersData : []);
        setIsLoading(false);
      })
      .catch(console.error);
  }, []);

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

  // ✅ Auto-fetch next order number when customer changes
  const handleCustomerChange = async (customerId: string) => {
    const newData = { ...formData, customerId };
    if (customerId && !editingId) {
      try {
        const res = await fetch(`/api/orders/next-number?customerId=${customerId}`);
        const data = await res.json();
        if (data.orderNumber) newData.orderNumber = data.orderNumber;
      } catch (e) { console.error(e); }
    }
    setFormData(newData);
  };

  const openEdit = (order: any) => {
    setEditingId(order.id);
    setFormData({
      customerId: order.customerId, openDate: toDateInput(order.openDate), closedDate: toDateInput(order.closedDate),
      probability: String(order.probability), totalValue: String(order.totalValue),
      description: order.description || '', orderNumber: order.orderNumber || '', attachmentName: order.attachmentName || '', attachmentData: order.attachmentData || '',
    });
    setSelectedOrder(null); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNew = () => {
    setEditingId(null);
    setFormData({ customerId: '', openDate: '', closedDate: '', probability: '100', totalValue: '', description: '', orderNumber: '', attachmentName: '', attachmentData: '' });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...formData, probability: parseInt(formData.probability) || 100, totalValue: parseFloat(formData.totalValue) || 0 };
    if (editingId) {
      const res = await fetch(`/api/orders/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) { const u = await res.json(); setOrders(orders.map(o => o.id === u.id ? u : o)); } else { alert('Failed to update order.'); return; }
    } else {
      const res = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) setOrders([await res.json(), ...orders]); else { alert('Failed to save order.'); return; }
    }
    setShowForm(false); setEditingId(null);
    setFormData({ customerId: '', openDate: '', closedDate: '', probability: '100', totalValue: '', description: '', orderNumber: '', attachmentName: '', attachmentData: '' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this order?')) return;
    const res = await fetch(`/api/orders/${id}`, { method: 'DELETE' });
    if (res.ok) { setOrders(orders.filter(o => o.id !== id)); setSelectedOrder(null); }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const Papa = (await import('papaparse')).default;
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: async (results) => {
      if (confirm(`Import ${results.data.length} orders?`)) {
        const res = await fetch('/api/orders/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: results.data }) });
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

  const totalValue = orders.reduce((s, o) => s + Number(o.totalValue || 0), 0);
  const closedOrders = orders.filter(o => o.closedDate).length;

  if (isLoading) return (<div className="flex flex-col items-center justify-center h-64 gap-3"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="text-sm text-slate-500">Loading...</p></div>);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
          <p className="text-slate-500 text-sm mt-1">Confirmed deals that have been converted to orders.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/orders/export" download="orders.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition">📥 Export</a>
          <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition cursor-pointer">📤 Import<input type="file" accept=".csv" className="hidden" onChange={handleImport} /></label>
          <button onClick={openNew} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New Order</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">📦</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Total Orders</p><p className="text-xl font-bold text-slate-900">{orders.length}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-sm flex items-center gap-4 bg-emerald-50/30"><div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">💰</div><div><p className="text-xs font-semibold text-emerald-700 uppercase">Total Value</p><p className="text-xl font-bold text-emerald-900">RM {Math.round(totalValue).toLocaleString()}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-violet-50 flex items-center justify-center text-violet-600">✅</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Closed Orders</p><p className="text-xl font-bold text-slate-900">{closedOrders}</p></div></div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4"><div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">📊</div><div><p className="text-xs font-semibold text-slate-500 uppercase">Open Orders</p><p className="text-xl font-bold text-slate-900">{orders.length - closedOrders}</p></div></div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2"><span className="w-1 h-6 bg-blue-600 rounded-full"></span>{editingId ? 'Edit Order' : 'Add New Order'}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Customer *</label>
              <select required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.customerId} onChange={e => handleCustomerChange(e.target.value)}>
                <option value="">Select...</option>{customers.map((c: any) => <option key={c.id} value={c.id}>{c.companyName}{c.prefix ? ` (${c.prefix})` : ''}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Order Number <span className="text-slate-400 normal-case">(auto from prefix)</span></label>
              <input type="text" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-mono font-bold" value={formData.orderNumber} onChange={e => setFormData({...formData, orderNumber: e.target.value})} placeholder="Auto-generated from customer prefix" />
            </div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Open Date</label><input type="date" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.openDate} onChange={e => setFormData({...formData, openDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Closed Date</label><input type="date" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.closedDate} onChange={e => setFormData({...formData, closedDate: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Total Value (RM)</label><input type="number" min="0" step="0.01" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm" value={formData.totalValue} onChange={e => setFormData({...formData, totalValue: e.target.value})} /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Attachment</label><input type="file" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" onChange={handleFileChange} />{formData.attachmentName && <p className="text-xs text-emerald-600 mt-1">✅ {formData.attachmentName}</p>}</div>
            <div className="space-y-1.5 md:col-span-2"><label className="text-xs font-semibold text-slate-500 uppercase">Description</label><textarea className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm resize-none" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
            <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">{editingId ? '💾 Update Order' : '💾 Save Order'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50"><tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Customer</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Order #</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Duration</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Total Value</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">File</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
            </tr></thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {orders.length === 0 ? (<tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">No orders found.</td></tr>) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-blue-50 cursor-pointer" onClick={() => setSelectedOrder(order)}>
                    <td className="px-6 py-4"><div className="text-sm font-semibold text-slate-900">{order.customer?.companyName || 'Unknown'}</div>{order.description && <div className="text-xs text-slate-500 truncate max-w-[200px]">{order.description}</div>}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-medium font-mono font-bold">{order.orderNumber || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{calculateDuration(order.openDate, order.closedDate)}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-900">RM {Number(order.totalValue).toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm">{order.attachmentName ? <a href={order.attachmentData} download={order.attachmentName} onClick={(e) => e.stopPropagation()} className="text-blue-600 hover:underline">📎 {order.attachmentName.length > 15 ? order.attachmentName.substring(0,15)+'...' : order.attachmentName}</a> : <span className="text-slate-400">-</span>}</td>
                    <td className="px-6 py-4">{order.closedDate ? <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-200">✅ Closed</span> : <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-amber-50 text-amber-700 border-amber-200">⏳ Open</span>}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col">
            <div className="shrink-0 border-b border-slate-200 p-6 flex justify-between items-start bg-white rounded-t-2xl">
              <div><h2 className="text-2xl font-bold text-slate-900">📦 {selectedOrder.customer?.companyName || 'Unknown'}</h2><p className="text-sm text-slate-500 mt-1">Order #{selectedOrder.orderNumber || 'N/A'}</p></div>
              <button onClick={() => setSelectedOrder(null)} className="w-10 h-10 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricBox label="Total Value" value={`RM ${Number(selectedOrder.totalValue).toLocaleString()}`} color="text-emerald-600" />
                <MetricBox label="Order Number" value={selectedOrder.orderNumber || 'N/A'} color="text-blue-600" />
                <MetricBox label="Duration" value={calculateDuration(selectedOrder.openDate, selectedOrder.closedDate)} color="text-slate-700" />
                <MetricBox label="Status" value={selectedOrder.closedDate ? 'Closed' : 'Open'} color={selectedOrder.closedDate ? 'text-emerald-600' : 'text-amber-600'} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailRow label="Open Date" value={new Date(selectedOrder.openDate).toLocaleDateString()} />
                <DetailRow label="Closed Date" value={selectedOrder.closedDate ? new Date(selectedOrder.closedDate).toLocaleDateString() : 'Not closed yet'} />
              </div>
              {selectedOrder.description && <div><h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Description</h4><p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-200">{selectedOrder.description}</p></div>}
              <div><h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Attachment</h4>{selectedOrder.attachmentName ? (<a href={selectedOrder.attachmentData} download={selectedOrder.attachmentName} className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"><div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl">📎</div><div className="flex-1"><p className="font-semibold text-blue-900">{selectedOrder.attachmentName}</p><p className="text-xs text-blue-600">Click to download</p></div><button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold">Download</button></a>) : (<p className="text-sm text-slate-400 bg-slate-50 border border-dashed border-slate-300 rounded-lg p-4">No file attached.</p>)}</div>
            </div>
            <div className="shrink-0 border-t border-slate-200 p-6 flex justify-between bg-white rounded-b-2xl">
              <button onClick={() => handleDelete(selectedOrder.id)} className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700">🗑️ Delete Order</button>
              <div className="flex gap-3"><button onClick={() => openEdit(selectedOrder)} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">✏️ Edit</button><button onClick={() => setSelectedOrder(null)} className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-lg text-sm font-semibold hover:bg-slate-300">Close</button></div>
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
