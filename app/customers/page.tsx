'use client';
import { useState, useEffect } from 'react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [customFields, setCustomFields] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showDesigner, setShowDesigner] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState('TEXT');
  
  const [form, setForm] = useState({ companyName: '', pic: '', businessPhone: '', address: '', email: '', customData: {} as any });

  useEffect(() => {
    fetch('/api/customers').then(res => res.json()).then(setCustomers);
    fetch('/api/custom-fields?target=CUSTOMER').then(res => res.json()).then(setCustomFields);
  }, []);

  const handleAddField = async () => {
    if (!newFieldName) return;
    const res = await fetch('/api/custom-fields', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'CUSTOMER', name: newFieldName, type: newFieldType })
    });
    if (res.ok) {
      const field = await res.json();
      setCustomFields([...customFields, field]);
      setNewFieldName('');
    }
  };

  const handleDeleteField = async (id: string) => {
    await fetch('/api/custom-fields', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    setCustomFields(customFields.filter(f => f.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    if (res.ok) {
      setCustomers([await res.json(), ...customers]);
      setShowForm(false);
      setForm({ companyName: '', pic: '', businessPhone: '', address: '', email: '', customData: {} });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your client database.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setShowDesigner(true)} className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition flex items-center gap-2">⚙️ Columns</button>
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">+ New</button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required placeholder="Company Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.companyName} onChange={e => setForm({...form, companyName: e.target.value})} />
          <input required placeholder="PIC Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.pic} onChange={e => setForm({...form, pic: e.target.value})} />
          <input required placeholder="Business Phone" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.businessPhone} onChange={e => setForm({...form, businessPhone: e.target.value})} />
          <input required type="email" placeholder="Email" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <input required placeholder="Address" className="border border-slate-300 rounded-lg px-3 py-2 text-sm md:col-span-2" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          
          {/* Dynamic Custom Fields in Form */}
          {customFields.map((field) => (
            <div key={field.id} className="space-y-1">
              <label className="text-xs font-semibold text-slate-500 uppercase">{field.name}</label>
              <input 
                type={field.type.toLowerCase()} 
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm" 
                value={form.customData[field.name] || ''} 
                onChange={e => setForm({...form, customData: {...form.customData, [field.name]: e.target.value}})} 
              />
            </div>
          ))}
          
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold md:col-span-2">Save Customer</button>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Company</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">PIC</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Email</th>
                {/* Dynamic Custom Headers */}
                {customFields.map(f => (
                  <th key={f.id} className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{f.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {customers.map(c => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 text-sm font-medium text-slate-900">{c.companyName}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{c.pic}</td>
                  <td className="px-6 py-4 text-sm text-blue-600">{c.email}</td>
                  {/* Dynamic Custom Data Cells */}
                  {customFields.map(f => (
                    <td key={f.id} className="px-6 py-4 text-sm text-slate-600">{c.customData?.[f.name] || '-'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Column Designer Modal */}
      {showDesigner && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">⚙️ Column Designer</h2>
            <div className="space-y-4">
              <div className="flex gap-2">
                <input 
                  placeholder="Column Name (e.g. Tax ID)" 
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm" 
                  value={newFieldName} 
                  onChange={e => setNewFieldName(e.target.value)} 
                />
                <select className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={newFieldType} onChange={e => setNewFieldType(e.target.value)}>
                  <option value="TEXT">Text</option>
                  <option value="NUMBER">Number</option>
                  <option value="DATE">Date</option>
                </select>
                <button onClick={handleAddField} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold">Add</button>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {customFields.map(f => (
                  <div key={f.id} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium text-slate-700">{f.name} <span className="text-xs text-slate-400">({f.type})</span></span>
                    <button onClick={() => handleDeleteField(f.id)} className="text-red-500 hover:text-red-700 text-sm">Delete</button>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => setShowDesigner(false)} className="mt-6 w-full bg-slate-200 text-slate-800 py-2 rounded-lg text-sm font-semibold hover:bg-slate-300">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
