'use client';
import { useState } from 'react';

export default function AdminMenu() {
  const [open, setOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleSeed = async () => {
    if (!confirm('This will add sample data to your CRM. Continue?')) return;
    setSeeding(true);
    try {
      await fetch('/api/seed', { method: 'POST' });
      await new Promise(r => setTimeout(r, 1200));
      window.location.reload();
    } catch (e) { alert('Failed to seed data'); }
    setSeeding(false);
  };

  const handleClear = async () => {
    if (!confirm('⚠️ WARNING: This will DELETE ALL data. This cannot be undone!\n\nAre you sure?')) return;
    if (!confirm('Really sure? All data will be permanently deleted!')) return;
    setClearing(true);
    try {
      await fetch('/api/clear', { method: 'POST' });
      await new Promise(r => setTimeout(r, 1200));
      window.location.reload();
    } catch (e) { alert('Failed to clear data'); }
    setClearing(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white text-sm font-medium transition"
      >
        <span className="flex items-center gap-2">⚙️ Admin Tools</span>
        <span className={`transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)}></div>
          <div className="absolute bottom-full mb-2 left-0 w-full bg-slate-800 rounded-lg shadow-xl border border-slate-700 py-1 z-20 overflow-hidden">
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="w-full text-left px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-700 flex items-center gap-2 disabled:opacity-50"
            >
              {seeding ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-slate-300"></div> : '⚡'}
              {seeding ? 'Loading...' : 'Load Sample Data'}
            </button>
            <button
              onClick={handleClear}
              disabled={clearing}
              className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-red-900/30 flex items-center gap-2 disabled:opacity-50"
            >
              {clearing ? <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-400"></div> : '🗑️'}
              {clearing ? 'Clearing...' : 'Clear All Data'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
