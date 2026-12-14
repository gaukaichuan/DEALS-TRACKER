'use client';
import { useState, useEffect } from 'react';

export default function DealsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState({
    customerId: '', openDate: '', projectStartDate: '', projectClosedDate: '',
    probability: '', estimatedRevenue: '', quotationSent: false, rating: 'COLD', description: ''
  });

  useEffect(() => { 
    fetch('/api/deals').then(res => res.json()).then(setDeals).catch(console.error); 
    fetch('/api/customers').then(res => res.json()).then(setCustomers).catch(console.error);
  }, []);

  const calculateDuration = (start: string, end: string | null) => {
    if (!end) return 'Ongoing';
    const diffDays = Math.ceil(Math.abs(new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24));
    return `${diffDays} days`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const payload = {
      ...formData,
      probability: parseInt(formData.probability) || 0,
      estimatedRevenue: parseFloat(formData.estimatedRevenue) || 0,
    };

    const res = await fetch('/api/deals', {
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify(payload),
    });
    
    if (res.ok) {
      setDeals([await res.json(), ...deals]);
      setShowForm(false);
      setFormData({ customerId: '', openDate: '', projectStartDate: '', projectClosedDate: '', probability: '', estimatedRevenue: '', quotationSent: false, rating: 'COLD', description: '' });
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto font-sans">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Deals / Opportunities</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          {showForm ? 'Cancel' : '+ New Deal'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow mb-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <select required className="border p-2 rounded" value={formData.customerId} onChange={e => setFormData({...formData, customerId: e.target.value})}>
            <option value="">Select Customer...</option>
            {customers.map((c: any) => (
              <option key={c.id} value={c.id}>{c.companyName}</option>
            ))}
          </select>
          
          <input type="date" required className="border p-2 rounded" value={formData.openDate} onChange={e => setFormData({...formData, openDate: e.target.value})} />
          <input type="date" required className="border p-
