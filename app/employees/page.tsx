'use client';
import { useState, useEffect } from 'react';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', department: '', email: '', mobilePhone: '', address: '' });

  useEffect(() => { fetch('/api/employees').then(res => res.json()).then(setEmployees); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/employees', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    if (res.ok) { setEmployees([await res.json(), ...employees]); setShowForm(false); setForm({ name: '', department: '', email: '', mobilePhone: '', address: '' }); }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const Papa = (await import('papaparse')).default;
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: async (results) => {
      if (confirm(`Import ${results.data.length} employees?`)) {
        const res = await fetch('/api/employees/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: results.data }) });
        const result = await res.json();
        alert(`✅ Success: ${result.success}\n❌ Failed: ${result.failed}\n${result.errors?.slice(0, 5).join('\n') || ''}`);
        window.location.reload();
      }
    }});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your team members.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/templates/employees_template.xls" download="employees_template.xls" className="px-4 py-2 bg-slate-200 text-slate-800 rounded-lg text-sm font-medium hover:bg-slate-300 transition flex items-center gap-2">📄 Template</a>
          <a href="/api/employees/export" download="employees.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition flex items-center gap-2">📥 Export</a>
          <label className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition flex items-center gap-2 cursor-pointer">📤 Import<input type="file" accept=".csv" className="hidden" onChange={handleImport} /></label>
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New</button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required placeholder="Full Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          <input required placeholder="Department" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.department} onChange={e => setForm({...form, department: e.target.value})} />
          <input required type="email" placeholder="Email" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <input required placeholder="Mobile Phone" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.mobilePhone} onChange={e => setForm({...form, mobilePhone: e.target.value})} />
          <input required placeholder="Address" className="border border-slate-300 rounded-lg px-3 py-2 text-sm md:col-span-2" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold md:col-span-2">Save Employee</button>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Department</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Mobile</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Address</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {employees.map(emp => (
              <tr key={emp.id} className="hover:bg-slate-50">
                <td className="px-6 py-4 text-sm font-medium text-slate-900">{emp.name}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{emp.department}</td>
                <td className="px-6 py-4 text-sm text-blue-600">{emp.email}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{emp.mobilePhone}</td>
                <td className="px-6 py-4 text-sm text-slate-600">{emp.address}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
