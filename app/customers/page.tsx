'use client';
import { useState, useEffect } from 'react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ companyName: '', pic: '', businessPhone: '', address: '', email: '' });

  useEffect(() => { 
    fetch('/api/customers').then(res => res.json()).then(setCustomers); 
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/customers', { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify(form) 
    });
    if (res.ok) { 
      setCustomers([await res.json(), ...customers]); 
      setShowForm(false); 
      setForm({ companyName: '', pic: '', businessPhone: '', address: '', email: '' }); 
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
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New</button>
        </div>
      </div>

      {/* Add Customer Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required placeholder="Company Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.companyName} onChange={e => setForm({...form, companyName: e.target.value})} />
          <input required placeholder="PIC Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.pic} onChange={e => setForm({...form, pic: e.target.value})} />
          <input required placeholder="Business Phone" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.businessPhone} onChange={e => setForm({...form, businessPhone: e.target.value})} />
          <input required type="email" placeholder="Email" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <input required placeholder="Address" className="border border-slate-300 rounded-lg px-3 py-2 text-sm md:col-span-2" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold md:col-span-2 hover:bg-blue-700 transition">Save Customer</button>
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
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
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
    </div>
  );
}
