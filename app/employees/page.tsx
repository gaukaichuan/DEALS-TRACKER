'use client';
import { useState, useEffect } from 'react';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [form, setForm] = useState({ name: '', department: '', email: '', mobilePhone: '', address: '' });

  useEffect(() => { 
    fetch('/api/employees').then(res => res.json()).then(setEmployees); 
  }, []);

  const openEdit = (emp: any) => {
    setEditingId(emp.id);
    setForm({
      name: emp.name,
      department: emp.department,
      email: emp.email,
      mobilePhone: emp.mobilePhone,
      address: emp.address,
    });
    setSelectedEmployee(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let res;
    if (editingId) {
      res = await fetch(`/api/employees/${editingId}`, { 
        method: 'PUT', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(form) 
      });
    } else {
      res = await fetch('/api/employees', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(form) 
      });
    }
    
    if (res.ok) { 
      const updatedEmp = await res.json();
      if (editingId) {
        setEmployees(employees.map(emp => emp.id === updatedEmp.id ? updatedEmp : emp));
      } else {
        setEmployees([updatedEmp, ...employees]); 
      }
      setShowForm(false); 
      setEditingId(null);
      setForm({ name: '', department: '', email: '', mobilePhone: '', address: '' }); 
    } else {
      alert('Failed to save employee.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setEmployees(employees.filter(emp => emp.id !== id));
      setSelectedEmployee(null);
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
        if (confirm(`Import ${results.data.length} employees?`)) {
          const res = await fetch('/api/employees/import', { 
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
          <h1 className="text-2xl font-bold text-slate-900">Employees</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your team members.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/templates/employees_template.xls" download="employees_template.xls" className="px-4 py-2 bg-slate-200 text-slate-800 rounded-lg text-sm font-medium hover:bg-slate-300 transition flex items-center gap-2">📄 Template</a>
          <a href="/api/employees/export" download="employees.csv" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition flex items-center gap-2">📥 Export</a>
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
            <h2 className="text-lg font-semibold text-slate-900">{editingId ? 'Edit Employee' : 'Add New Employee'}</h2>
          </div>
          <input required placeholder="Full Name" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          <input required placeholder="Department" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.department} onChange={e => setForm({...form, department: e.target.value})} />
          <input required type="email" placeholder="Email" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <input required placeholder="Mobile Phone" className="border border-slate-300 rounded-lg px-3 py-2 text-sm" value={form.mobilePhone} onChange={e => setForm({...form, mobilePhone: e.target.value})} />
          <input required placeholder="Address" className="border border-slate-300 rounded-lg px-3 py-2 text-sm md:col-span-2" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
          <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition shadow-sm shadow-blue-200">{editingId ? '💾 Update Employee' : '💾 Save Employee'}</button>
          </div>
        </form>
      )}

      {/* Employees Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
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
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500 text-sm">No employees found. Click "+ New" or "Import" to add your first team member.</td>
                </tr>
              ) : (
                employees.map(emp => (
                  <tr key={emp.id} className="hover:bg-blue-50 transition-colors cursor-pointer" onClick={() => setSelectedEmployee(emp)}>
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{emp.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{emp.department}</td>
                    <td className="px-6 py-4 text-sm text-blue-600">{emp.email}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{emp.mobilePhone}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{emp.address}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 👤 EMPLOYEE DETAIL MODAL */}
      {selectedEmployee && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full">
            <div className="border-b border-slate-200 p-6 flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">👤 {selectedEmployee.name}</h2>
                <p className="text-sm text-slate-500 mt-1">{selectedEmployee.department} • Employee Details</p>
              </div>
              <button onClick={() => setSelectedEmployee(null)} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition">✕</button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DetailRow label="Email" value={selectedEmployee.email} />
                <DetailRow label="Mobile Phone" value={selectedEmployee.mobilePhone} />
                <DetailRow label="Department" value={selectedEmployee.department} />
                <DetailRow label="Address" value={selectedEmployee.address} />
              </div>
            </div>

            <div className="border-t border-slate-200 p-6 flex justify-between">
              <button onClick={() => handleDelete(selectedEmployee.id)} className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition">🗑️ Delete Employee</button>
              <div className="flex gap-3">
                <button onClick={() => openEdit(selectedEmployee)} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition">✏️ Edit</button>
                <button onClick={() => setSelectedEmployee(null)} className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-lg text-sm font-semibold hover:bg-slate-300 transition">Close</button>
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
