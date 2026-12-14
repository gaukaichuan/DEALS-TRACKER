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
      setFormData({ cus
