'use client';
import { useState, useEffect } from 'react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({ companyName: '', pic: '', businessPhone: '', address: '', email: '' });

  useEffect(() => { 
    fetch('/api/customers').then(res => res.json()).then(setCustomers); 
  }, []);

  const openEdit = (cust: any) => {
    setEditingId(cust.id);
    setForm({
      companyName: cust.companyName,
      pic: cust.pic,
      businessPhone: cust.businessPhone,
      email: cust.email,
      address: cust.address,
    });
    setSelectedCustomer(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let res;
    if (editingId) {
      res = await fetch(`/api/customers/${editingId}`, { 
        method: 'PUT', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(form) 
      });
    } else {
      res = await fetch('/api/customers', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(form) 
      });
    }

    if (res.ok) {
      const updatedCust = await res.json();
      if (editingId) {
        setCustomers(customers.map(c => c.id === updatedCust.id ? updatedCust : c));
      } else {
        setCustomers([updatedCust, ...customers]);
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ companyName: '', pic: '', businessPhone: '', address: '', email: '' });
    } else {
      alert('Failed to save customer. (Note: Email must be unique.)');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this customer?')) return;
    const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setCustomers(customers.filter(c => c.id !== id));
      setSelectedCustomer(null);
    } else {
      alert('Cannot delete: this customer still has linked deals. Delete their deals first.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const Papa = (await import('papaparse')).default;
    Papa.parse(file, { 
      header: true, 
      skipEmptyLines: true, 
      complete: async (results) => {
        if (confirm(`Import ${results.data.length} customers?`)) {
          const res = await fetch('/api/customers/import', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ data: results.data }) 
          });
          const result = await res.json();
          alert(`✅ Success: ${result.success}\n❌ Failed: ${result.failed}\n${result.errors?.slice(0, 5).join('\n') || ''}`);
          window.location.reload();
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your client database.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/templates/customers_template.xls" download="customers_template.xls" className="px-4 py-2 bg-slate-200 text-slate-800 rounded-lg text-sm font-medium hover:bg-slate-300 transition flex items-center gap-2">📄 Template</a>
          <a href="/api/customers/export" download="customers.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition flex items-center gap-2">📥 Export</a>
          <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition flex items-center gap-2 cursor-pointer">
            📤 Import
            <input type="file" accept=".csv" className="hidden" onChange={handleImport} />
          </label>
          <button onClick={() => { setEditingId(null); setShowForm(!showForm); }} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New</button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 flex items-center gap-2 mb-2">
            <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
            <h2 className="text-lg font-semibold text-slate-900">{editingId ? 'Edit Customer' : 'Add New Customer'}</h2>
          </div>
          <input required placeholder="Company Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.companyName} onChange={e => setForm({...form, companyName: e.target.value})} />
          <input required placeholder="PIC Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.pic} onChange={e => setForm({...form, pic: e.target.value})} />
          <input required placeholder="Business Phone" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.businessPhone} onChange={e => setForm({...form, businessPhone: e.target.value})} />
          <input required type="email" placeholder="Email" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <input required placeholder="Address" className="border border-slate-300 rounded-lg px-3 py-2 text-sm md:col-span-2" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition shadow-sm shadow-blue-200">{editingId ? '💾 Update Customer' : '💾 Save Customer'}</button>
          </div>
        </form>
      )}

      {/* Customers Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Company</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">PIC</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Phone</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Address</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500 text-sm">No customers found. Click "+ New" or "Import" to add your first client.</td>
                </tr>
              ) : (
                customers.map(c => (
                  <tr key={c.id} className="hover:bg-blue-50 transition-colors cursor-pointer" onClick={() => setSelectedCustomer(c)}>
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{c.companyName}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{c.pic}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{c.businessPhone}</td>
                    <td className="px-6 py-4 text-sm text-blue-600">{c.email}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{c.address}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 🏢 CUSTOMER DETAIL MODAL */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full">
            <div className="border-b border-slate-200 p-6 flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">🏢 {selectedCustomer.companyName}</h2>
                <p className="text-sm text-slate-500 mt-1">Customer Details</p>
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition">✕</button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailRow label="PIC (Person In Contact)" value={selectedCustomer.pic} />
                <DetailRow label="Business Phone" value={selectedCustomer.businessPhone} />
                <DetailRow label="Email" value={selectedCustomer.email} />
                <DetailRow label="Address" value={selectedCustomer.address} />
              </div>
            </div>

            <div className="border-t border-slate-200 p-6 flex justify-between">
              <button onClick={() => handleDelete(selectedCustomer.id)} className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition">🗑️ Delete Customer</button>
              <div className="flex gap-3">
                <button onClick={() => openEdit(selectedCustomer)} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition">✏️ Edit</button>
                <button onClick={() => setSelectedCustomer(null)} className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-lg text-sm font-semibold hover:bg-slate-300 transition">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
      <p className="text-xs text-slate-500 font-semibold uppercase mb-1">{label}</p>
      <p className="text-sm font-medium text-slate-900">{value || '-'}</p>
    </div>
  );
}
