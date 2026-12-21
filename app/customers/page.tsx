'use client';
import { useState, useEffect } from 'react';

interface Contact {
  id?: string;
  name: string;
  phone: string;
  email: string;
  position: string;
  isPrimary: boolean;
}

// ✅ List of countries for the dropdown
const countries = [
  "Malaysia", "Singapore", "Indonesia", "Thailand", "Vietnam", "Philippines", "Brunei",
  "United States", "United Kingdom", "Australia", "New Zealand", "Canada",
  "China", "Japan", "South Korea", "India",
  "Germany", "France", "Italy", "Spain", "Netherlands",
  "United Arab Emirates", "Saudi Arabia", "Qatar",
  "Brazil", "Mexico", "Argentina",
  "South Africa", "Nigeria", "Egypt",
  "Other"
];

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  // ✅ Added country to form data
  const [formData, setFormData] = useState({
    companyName: '', prefix: '', businessPhone: '', role: '', address: '', country: ''
  });
  const [contacts, setContacts] = useState<Contact[]>([]);

  useEffect(() => {
    fetch('/api/customers')
      .then(res => res.json())
      .then(data => setCustomers(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const openNew = () => {
    setEditingId(null);
    setFormData({ companyName: '', prefix: '', businessPhone: '', role: '', address: '', country: '' });
    setContacts([{ name: '', phone: '', email: '', position: '', isPrimary: true }]);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEdit = (customer: any) => {
    setEditingId(customer.id);
    setFormData({
      companyName: customer.companyName || '',
      prefix: customer.prefix || '',
      businessPhone: customer.businessPhone || '',
      role: customer.role || '',
      address: customer.address || '',
      country: customer.country || '' // ✅ Added
    });
    if (customer.contacts && customer.contacts.length > 0) {
      setContacts(customer.contacts);
    } else {
      setContacts([{ name: customer.pic || '', phone: customer.businessPhone || '', email: '', position: customer.role || '', isPrimary: true }]);
    }
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ companyName: '', prefix: '', businessPhone: '', role: '', address: '', country: '' });
    setContacts([]);
  };

  const addContact = () => setContacts([...contacts, { name: '', phone: '', email: '', position: '', isPrimary: false }]);

  const removeContact = (index: number) => {
    const updated = contacts.filter((_, i) => i !== index);
    if (!updated.some(c => c.isPrimary) && updated.length > 0) updated[0].isPrimary = true;
    setContacts(updated);
  };

  const updateContact = (index: number, field: keyof Contact, value: string | boolean) => {
    const updated = [...contacts];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'isPrimary' && value === true) {
      updated.forEach((c, i) => { if (i !== index) c.isPrimary = false; });
    }
    setContacts(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (contacts.length === 0 || !contacts.some(c => c.name.trim())) {
      alert('⚠️ Please add at least one contact with a name.');
      return;
    }
    const payload = { ...formData, contacts };
    if (editingId) {
      const res = await fetch(`/api/customers/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) { const u = await res.json(); setCustomers(customers.map(c => c.id === u.id ? u : c)); }
      else { alert('Failed to update customer.'); return; }
    } else {
      const res = await fetch('/api/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) setCustomers([await res.json(), ...customers]);
      else { alert('Failed to save customer.'); return; }
    }
    handleCancel();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this customer?')) return;
    const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
    if (res.ok) setCustomers(customers.filter(c => c.id !== id));
  };

  if (isLoading) return (<div className="flex flex-col items-center justify-center h-64 gap-3"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="text-sm text-slate-500">Loading...</p></div>);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customers</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your client database.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/customers/export" download="customers.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition">📥 Export</a>
          <button onClick={openNew} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New Customer</button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-blue-600 rounded-full"></span>
            {editingId ? 'Edit Customer' : 'Add New Customer'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Section 1: Company Details */}
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <h3 className="text-sm font-bold text-slate-700 uppercase mb-3 flex items-center gap-2">
                <span className="w-1 h-4 bg-blue-600 rounded-full"></span>
                Company Details
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Company Name *</label>
                  <input type="text" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.companyName} onChange={e => setFormData({...formData, companyName: e.target.value})} placeholder="e.g. Acme Corporation" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Prefix <span className="text-slate-400 normal-case">(for Order No auto-gen)</span></label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white font-mono" value={formData.prefix} onChange={e => setFormData({...formData, prefix: e.target.value.toUpperCase()})} placeholder="e.g. ACM" maxLength={10} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Business Phone</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.businessPhone} onChange={e => setFormData({...formData, businessPhone: e.target.value})} placeholder="+60123456789" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Role of PIC</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} placeholder="e.g. Procurement Manager" />
                </div>
                
                {/* ✅ Country Dropdown */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Country</label>
                  <select className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})}>
                    <option value="">Select Country...</option>
                    {countries.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {/* ✅ Address Textarea (3 lines) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Address</label>
                  <textarea 
                    rows={3} 
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white resize-none" 
                    value={formData.address} 
                    onChange={e => setFormData({...formData, address: e.target.value})} 
                    placeholder="Enter full address..." 
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Contacts */}
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-700 uppercase flex items-center gap-2">
                  <span className="w-1 h-4 bg-emerald-600 rounded-full"></span>
                  Contacts ({contacts.length})
                </h3>
                <button type="button" onClick={addContact} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition">+ Add Contact</button>
              </div>
              {contacts.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-sm">No contacts added yet. Click "+ Add Contact" to add one.</div>
              ) : (
                <div className="space-y-3">
                  {contacts.map((contact, index) => (
                    <div key={index} className={`p-4 rounded-lg border ${contact.isPrimary ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-600">Contact #{index + 1}</span>
                          {contact.isPrimary && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 border border-blue-200">⭐ Primary (PIC)</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          {!contact.isPrimary && <button type="button" onClick={() => updateContact(index, 'isPrimary', true)} className="text-xs text-blue-600 hover:text-blue-800 font-medium">Make Primary</button>}
                          <button type="button" onClick={() => removeContact(index)} className="text-xs text-red-600 hover:text-red-800 font-medium">✕ Remove</button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div><label className="text-[10px] font-semibold text-slate-500 uppercase">Name *</label><input type="text" required value={contact.name} onChange={e => updateContact(index, 'name', e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white" placeholder="Full name" /></div>
                        <div><label className="text-[10px] font-semibold text-slate-500 uppercase">Phone</label><input type="text" value={contact.phone} onChange={e => updateContact(index, 'phone', e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white" placeholder="+60..." /></div>
                        <div><label className="text-[10px] font-semibold text-slate-500 uppercase">Email</label><input type="email" value={contact.email} onChange={e => updateContact(index, 'email', e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white" placeholder="email@company.com" /></div>
                        <div><label className="text-[10px] font-semibold text-slate-500 uppercase">Position</label><input type="text" value={contact.position} onChange={e => updateContact(index, 'position', e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white" placeholder="e.g. Manager" /></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={handleCancel} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">{editingId ? '💾 Update Customer' : '💾 Save Customer'}</button>
            </div>
          </form>
        </div>
      )}

      {!showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Company</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Country</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Prefix</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Primary Contact</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Role of PIC</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Phone</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Contacts</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr></thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {customers.length === 0 ? (<tr><td colSpan={8} className="px-6 py-12 text-center text-slate-500">No customers found. Click "+ New Customer" to add one.</td></tr>) : (
                  customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-blue-50 transition">
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900">{customer.companyName}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{customer.country || <span className="text-slate-400">-</span>}</td>
                      <td className="px-6 py-4 text-sm font-mono font-bold text-slate-700">{customer.prefix || <span className="text-slate-400">-</span>}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{customer.pic || '-'}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{customer.role || '-'}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{customer.businessPhone || '-'}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {customer.contacts?.length > 0 ? (<span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">{customer.contacts.length} contact{customer.contacts.length > 1 ? 's' : ''}</span>) : '-'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button onClick={() => openEdit(customer)} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-100 border border-blue-200">✏️ Edit</button>
                          <button onClick={() => handleDelete(customer.id)} className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-100 border border-red-200">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
