'use client';
import { useState, useEffect } from 'react';

export default function DisciplinePage() {
  const [disciplines, setDisciplines] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({ title: '', leaderName: '', code: '' });

  useEffect(() => {
    fetch('/api/disciplines')
      .then(res => res.json())
      .then(data => setDisciplines(Array.isArray(data) ? data : []))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const openNew = () => { setEditingId(null); setFormData({ title: '', leaderName: '', code: '' }); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const openEdit = (d: any) => { setEditingId(d.id); setFormData({ title: d.title || '', leaderName: d.leaderName || '', code: d.code || '' }); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleCancel = () => { setShowForm(false); setEditingId(null); setFormData({ title: '', leaderName: '', code: '' }); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      const res = await fetch(`/api/disciplines/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      if (res.ok) { const u = await res.json(); setDisciplines(disciplines.map(d => d.id === u.id ? u : d)); } else { alert('Failed to update.'); return; }
    } else {
      const res = await fetch('/api/disciplines', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      if (res.ok) setDisciplines([await res.json(), ...disciplines]); else { alert('Failed to save.'); return; }
    }
    handleCancel();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this discipline?')) return;
    const res = await fetch(`/api/disciplines/${id}`, { method: 'DELETE' });
    if (res.ok) setDisciplines(disciplines.filter(d => d.id !== id));
  };

  if (isLoading) return (<div className="flex flex-col items-center justify-center h-64 gap-3"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div><p className="text-sm text-slate-500">Loading...</p></div>);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Discipline</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your discipline categories.</p>
        </div>
        <button onClick={openNew} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition">+ New Discipline</button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2"><span className="w-1 h-6 bg-blue-600 rounded-full"></span>{editingId ? 'Edit Discipline' : 'Add New Discipline'}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Title *</label><input type="text" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g. Engineering" /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Leader Name *</label><input type="text" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white" value={formData.leaderName} onChange={e => setFormData({...formData, leaderName: e.target.value})} placeholder="e.g. John Doe" /></div>
            <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-500 uppercase">Code *</label><input type="text" required className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white font-mono" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})} placeholder="e.g. ENG" /></div>
            <div className="md:col-span-3 flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button type="button" onClick={handleCancel} className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">{editingId ? '💾 Update' : '💾 Save'}</button>
            </div>
          </form>
        </div>
      )}

      {!showForm && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50"><tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Title</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Leader Name</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Code</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr></thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {disciplines.length === 0 ? (<tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">No disciplines yet. Click "+ New Discipline" to add one.</td></tr>) : (
                  disciplines.map((d) => (
                    <tr key={d.id} className="hover:bg-blue-50 transition">
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900">{d.title}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{d.leaderName}</td>
                      <td className="px-6 py-4 text-sm font-mono font-bold text-slate-700">{d.code}</td>
                      <td className="px-6 py-4"><div className="flex gap-2">
                        <button onClick={() => openEdit(d)} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-100 border border-blue-200">✏️ Edit</button>
                        <button onClick={() => handleDelete(d.id)} className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-100 border border-red-200">🗑️</button>
                      </div></td>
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
