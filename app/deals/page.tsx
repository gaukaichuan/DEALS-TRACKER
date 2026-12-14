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
          <input type="date" required className="border p-2 rounded" value={formData.projectStartDate} onChange={e => setFormData({...formData, projectStartDate: e.target.value})} />
          <input type="date" className="border p-2 rounded" value={formData.projectClosedDate} onChange={e => setFormData({...formData, projectClosedDate: e.target.value})} />
          <input type="number" min="0" max="100" required placeholder="Probability (%)" className="border p-2 rounded" value={formData.probability} onChange={e => setFormData({...formData, probability: e.target.value})} />
          <input type="number" min="0" step="0.01" required placeholder="Estimated Revenue" className="border p-2 rounded" value={formData.estimatedRevenue} onChange={e => setFormData({...formData, estimatedRevenue: e.target.value})} />
          
          <select required className="border p-2 rounded" value={formData.rating} onChange={e => setFormData({...formData, rating: e.target.value})}>
            <option value="HOT">🔥 HOT</option>
            <option value="WARM">⚠️ WARM</option>
            <option value="COLD">❄️ COLD</option>
          </select>
          
          <label className="flex items-center space-x-2 border p-2 rounded bg-gray-50">
            <input type="checkbox" checked={formData.quotationSent} onChange={e => setFormData({...formData, quotationSent: e.target.checked})} />
            <span>Quotation Sent</span>
          </label>
          
          <textarea placeholder="Description" className="border p-2 rounded md:col-span-2" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded md:col-span-2 hover:bg-green-700 font-bold">Save Deal</button>
        </form>
      )}

      <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="min-w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Duration</th>
              <th className="p-3 text-left">Probability</th>
              <th className="p-3 text-left">Revenue</th>
              <th className="p-3 text-left">Quotation</th>
              <th className="p-3 text-left">Rating</th>
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => (
              <tr key={deal.id} className="border-t hover:bg-gray-50">
                <td className="p-3 font-medium">{deal.customer?.companyName || 'Unknown'}</td>
                <td className="p-3 text-sm text-gray-600">{calculateDuration(deal.projectStartDate, deal.projectClosedDate)}</td>
                <td className="p-3">{deal.probability}%</td>
                <td className="p-3">${Number(deal.estimatedRevenue).toLocaleString()}</td>
                <td className="p-3">{deal.quotationSent ? '✅ Yes' : '❌ No'}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-bold ${deal.rating === 'HOT' ? 'bg-red-100 text-red-800' : deal.rating === 'WARM' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}`}>
                    {deal.rating}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
