'use client';
import { useState, useEffect } from 'react';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', department: '', email: '', mobilePhone: '', address: '' });

  useEffect(() => { 
    fetch('/api/employees').then(res => res.json()).then(setEmployees).catch(console.error); 
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/employees', { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify(form) 
    });
    if (res.ok) {
      setEmployees([await res.json(), ...employees]);
      setShowForm(false);
      setForm({ name: '', department: '', email: '', mobilePhone: '', address: '' });
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Employees</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">+ New Employee</button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required placeholder="Full Name" className="border p-2 rounded" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          <input required placeholder="Department" className="border p-2 rounded" value={form.department} onChange={e => setForm({...form, department: e.target.value})} />
          <input required type="email" placeholder="Email" className="border p-2 rounded" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <input required placeholder="Mobile Phone" className="border p-2 rounded" value={form.mobilePhone} onChange={e => setForm({...form, mobilePhone: e.target.value})} />
          <input required placeholder="Address" className="border p-2 rounded md:col-span-2" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded md:col-span-2 hover:bg-green-700 font-bold">Save Employee</button>
        </form>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">Name</th>
              <th className="p-3 text-left">Department</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Mobile</th>
            </tr>
          </thead>
          <tbody>
            {employees.length === 0 ? (
              <tr><td colSpan={4} className="p-4 text-center text-gray-500">No employees found. Add one above!</td></tr>
            ) : (
              employees.map(emp => (
                <tr key={emp.id} className="border-t hover:bg-gray-50">
                  <td className="p-3 font-medium">{emp.name}</td>
                  <td className="p-3"><span className="bg-gray-200 px-2 py-1 rounded text-sm">{emp.department}</span></td>
                  <td className="p-3 text-blue-600">{emp.email}</td>
                  <td className="p-3">{emp.mobilePhone}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
