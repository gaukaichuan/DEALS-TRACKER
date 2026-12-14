'use client';
import { useState, useEffect } from 'react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ companyName: '', pic: '', businessPhone: '', address: '', email: '' });

  useEffect(() => { fetch('/api/customers').then(res => res.json()).then(setCustomers); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    if (res.ok) {
      setCustomers([await res.json(), ...customers]);
      setShowForm(false);
      setForm({ companyName: '', pic: '', businessPhone: '', address: '', email: '' });
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Customers</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">+ New Customer</button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required placeholder="Company Name" className="border p-2 rounded" value={form.companyName} onChange={e => setForm({...form, companyName: e.target.value})} />
          <input required placeholder="PIC Name" className="border p-2 rounded" value={form.pic} onChange={e => setForm({...form, pic: e.target.value})} />
          <input required placeholder="Business Phone" className="border p-2 rounded" value={form.businessPhone} onChange={e => setForm({...form, businessPhone: e.target.value})} />
          <input required type="email" placeholder="Email" className="border p-2 rounded" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <input required placeholder="Address" className="border p-2 rounded md:col-span-2" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded md:col-span-2 hover:bg-green-700 font-bold">Save Customer</button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">Company</th>
              <th className="p-3 text-left">PIC</th>
              <th className="p-3 text-left">Phone</th>
              <th className="p-3 text-left">Email</th>
            </tr>
          </thead>
          <tbody>
            {customers.map(c => (
              <tr key={c.id} className="border-t hover:bg-gray-50">
                <td className="p-3 font-medium">{c.companyName}</td>
                <td className="p-3">{c.pic}</td>
                <td className="p-3">{c.businessPhone}</td>
                <td className="p-3 text-blue-600">{c.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
