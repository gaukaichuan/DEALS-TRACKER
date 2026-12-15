'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [stats, setStats] = useState({ totalDeals: 0, totalRevenue: 0, hotDeals: 0, customers: 0 });
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    fetch('/api/deals').then(res => res.json()).then(deals => {
      const revenue = deals.reduce((sum: number, d: any) => sum + Number(d.estimatedRevenue), 0);
      const hot = deals.filter((d: any) => d.rating === 'HOT').length;
      setStats(prev => ({ ...prev, totalDeals: deals.length, totalRevenue: revenue, hotDeals: hot }));
    });
    fetch('/api/customers').then(res => res.json()).then(cust => {
      setStats(prev => ({ ...prev, customers: cust.length }));
    });
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-slate-500 mt-1">Welcome back! Here is what is happening with your business today.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/customers" className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition shadow-sm">
            + New Customer
          </Link>
          <Link href="/deals" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm shadow-blue-200">
            + New Deal
          </Link>
          {/* 📘 NEW: Formula Guide Button */}
          <button 
            onClick={() => setShowGuide(true)} 
            className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition shadow-sm shadow-violet-200 flex items-center gap-2"
          >
            📘 Formula Guide
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Deals" value={stats.totalDeals.toString()} icon="💼" color="bg-blue-50 text-blue-600" border="border-blue-100" />
        <StatCard title="Est. Revenue" value={`RM ${stats.totalRevenue.toLocaleString()}`} icon="💰" color="bg-emerald-50 text-emerald-600" border="border-emerald-100" />
        <StatCard title="Hot Opportunities" value={stats.hotDeals.toString()} icon="🔥" color="bg-rose-50 text-rose-600" border="border-rose-100" />
        <StatCard title="Total Customers" value={stats.customers.toString()} icon="🏢" color="bg-violet-50 text-violet-600" border="border-violet-100" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">🚀</div>
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Ready to grow your business?</h2>
        <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
          Start by adding your first customer or logging a new deal opportunity using the buttons above.
        </p>
      </div>

      {/* 📘 FORMULA GUIDE MODAL */}
      {showGuide && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex justify-between items-center z-10">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  📘 CRM Formula Guide
                </h2>
                <p className="text-sm text-slate-500 mt-1">Complete reference for all calculations in the system</p>
              </div>
              <button 
                onClick={() => setShowGuide(false)}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-8">
              
              {/* Section 1: Probability Methods */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-sm">🎯</span>
                  Probability Calculation Methods
                </h3>
                <p className="text-sm text-slate-600 mb-4">The Deals page offers 5 methods to calculate deal probability. Select the method that best fits your sales process.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormulaCard
                    title="⚡ Smart Blended (Recommended)"
                    description="Combines multiple signals for the most accurate prediction"
                    formula={`Base (Rating): HOT=80, WARM=50, COLD=20
+10 if Quotation Sent
+15 if Overdue | +10 if ≤30 days
-10 if >90 days | -10 if no date
-10 if >RM50k | -20 if >RM100k
Final: Clamped between 5% - 95%`}
                    example="HOT + Quotation + 20 days − RM60k deal
= 80 + 10 + 10 − 10 = 90%"
                    color="blue"
                  />
                  <FormulaCard
                    title="By Rating"
                    description="Simple fixed mapping based on deal temperature"
                    formula={`HOT  → 80%
WARM → 50%
COLD → 20%`}
                    example="Select HOT → Probability = 80%"
                    color="rose"
                  />
                  <FormulaCard
                    title="By Days to Close"
                    description="Based on how soon the deal is expected to close"
                    formula={`Overdue       → 100%
≤ 15 days     → 90%
≤ 30 days     → 60%
> 30 days     → 30%
No date set   → 10%`}
                    example="Close date in 10 days → 90%"
                    color="amber"
                  />
                  <FormulaCard
                    title="By Deal Size (RM)"
                    description="Larger deals typically have lower close rates"
                    formula={`≤ RM 10,000  → 80%
≤ RM 50,000  → 60%
> RM 50,000  → 40%`}
                    example="RM 60,000 deal → 40%"
                    color="emerald"
                  />
                </div>

                <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <h4 className="font-semibold text-slate-900 mb-2">🔒 Manual Entry</h4>
                  <p className="text-sm text-slate-600">Select "Manual Entry" to unlock the probability field and type any value between 0-100% directly.</p>
                </div>
              </section>

              {/* Section 2: Revenue Calculations */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm">💰</span>
                  Revenue Calculations
                </h3>
                
                <div className="space-y-3">
                  <CalcRow
                    label="Weighted Revenue (Per Deal)"
                    formula="Estimated Revenue × (Probability ÷ 100)"
                    example="RM 50,000 × (80 ÷ 100) = RM 40,000"
                  />
                  <CalcRow
                    label="Total Pipeline"
                    formula="Sum of all Estimated Revenues"
                    example="RM 50,000 + RM 30,000 + RM 20,000 = RM 100,000"
                  />
                  <CalcRow
                    label="Weighted Forecast"
                    formula="Sum of all Weighted Revenues"
                    example="RM 40,000 + RM 15,000 + RM 4,000 = RM 59,000"
                  />
                  <CalcRow
                    label="Weighted Ratio (Insights)"
                    formula="(Total Weighted ÷ Total Unweighted) × 100"
                    example="(RM 59,000 ÷ RM 100,000) × 100 = 59%"
                  />
                  <CalcRow
                    label="Average Probability"
                    formula="Sum of all Probabilities ÷ Number of Deals"
                    example="(80 + 50 + 20) ÷ 3 = 50%"
                  />
                </div>
              </section>

              {/* Section 3: Duration */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center text-sm">⏱️</span>
                  Duration Calculation
                </h3>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <div className="font-mono text-sm text-slate-700 mb-2">
                    Duration = (Project Closed Date − Project Start Date) in days
                  </div>
                  <p className="text-sm text-slate-600">
                    If no <strong>Project Closed Date</strong> is set, the duration displays as <span className="font-semibold text-slate-900">"Ongoing"</span>.
                  </p>
                  <div className="mt-3 text-xs text-slate-500 font-mono bg-white p-2 rounded border border-slate-200">
                    Example: Start: 2024-01-01, Close: 2024-03-15 → 74 days
                  </div>
                </div>
              </section>

              {/* Section 4: Insights Breakdown */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center text-sm">📈</span>
                  Insights Page Breakdown
                </h3>
                <p className="text-sm text-slate-600 mb-4">The Insights page shows forecasts for <strong>open deals only</strong> (deals without a closed date).</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <h4 className="font-semibold text-slate-900 mb-2">By Deal Rating</h4>
                    <p className="text-xs text-slate-600 mb-2">Groups deals by HOT / WARM / COLD and shows:</p>
                    <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                      <li>Count of deals per rating</li>
                      <li>Unweighted total (best case)</li>
                      <li>Weighted total (realistic)</li>
                      <li>Weighted ratio percentage</li>
                    </ul>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <h4 className="font-semibold text-slate-900 mb-2">By Expected Close Date</h4>
                    <p className="text-xs text-slate-600 mb-2">Groups deals by timeline:</p>
                    <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                      <li>🔴 Overdue (past close date)</li>
                      <li>⏳ Next 30 Days</li>
                      <li>🗓️ Next 90 Days</li>
                      <li>🔭 Future (&gt;90 days or no date)</li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* Section 5: Import/Export */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center text-sm">📤</span>
                  Import / Export Guide
                </h3>
                <div className="space-y-3">
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <h4 className="font-semibold text-slate-900 mb-2">📥 Export (CSV)</h4>
                    <p className="text-sm text-slate-600">Downloads all records as a CSV file compatible with Excel, Google Sheets, and Numbers.</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <h4 className="font-semibold text-slate-900 mb-2">📄 Template (XLS)</h4>
                    <p className="text-sm text-slate-600 mb-2">Downloads a pre-formatted Excel file with:</p>
                    <ul className="text-xs text-slate-600 list-disc list-inside space-y-1">
                      <li><strong>Grey headers</strong> showing required column names</li>
                      <li><strong>Red italic sample data</strong> showing the expected format</li>
                    </ul>
                    <p className="text-xs text-slate-500 mt-2">💡 Delete the red sample row, add your real data, save as CSV, then import.</p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <h4 className="font-semibold text-slate-900 mb-2">📤 Import (CSV)</h4>
                    <p className="text-sm text-slate-600 mb-2">Upload a CSV file to bulk-add records. The system will:</p>
                    <ul className="text-xs text-slate-600 list-disc list-inside space-y-1">
                      <li>Validate each row against required fields</li>
                      <li>Report success/failure counts</li>
                      <li>Show specific error messages for failed rows</li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* Section 6: File Attachments */}
              <section>
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center text-sm">📎</span>
                  File Attachments
                </h3>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <ul className="text-sm text-slate-600 space-y-2">
                    <li>✅ <strong>Max file size:</strong> 500KB per attachment</li>
                    <li>✅ <strong>Supported formats:</strong> PDF, Images (JPG, PNG), Documents</li>
                    <li>✅ <strong>Storage:</strong> Files are converted to Base64 and stored in the database</li>
                    <li>✅ <strong>Download:</strong> Click the 📎 link in the Deals table to download</li>
                  </ul>
                </div>
              </section>

            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-white border-t border-slate-200 p-6 flex justify-end">
              <button 
                onClick={() => setShowGuide(false)}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition shadow-sm shadow-blue-200"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color, border }: { title: string, value: string, icon: string, color: string, border: string }) {
  return (
    <div className={`bg-white rounded-xl border ${border} p-6 shadow-sm hover:shadow-md transition-all duration-200 group`}>
      <div className="flex items-center justify-between mb-4">
        <span className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center text-xl group-hover:scale-110 transition-transform`}>{icon}</span>
      </div>
      <h3 className="text-sm font-medium text-slate-500">{title}</h3>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}

// Helper component for formula cards
function FormulaCard({ title, description, formula, example, color }: { 
  title: string; description: string; formula: string; example: string; color: string 
}) {
  const bgColors: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200',
    rose: 'bg-rose-50 border-rose-200',
    amber: 'bg-amber-50 border-amber-200',
    emerald: 'bg-emerald-50 border-emerald-200',
  };
  return (
    <div className={`rounded-lg border p-4 ${bgColors[color] || 'bg-slate-50 border-slate-200'}`}>
      <h4 className="font-bold text-slate-900 mb-1">{title}</h4>
      <p className="text-xs text-slate-600 mb-3">{description}</p>
      <pre className="text-xs font-mono text-slate-800 bg-white/60 p-2 rounded border border-slate-200 whitespace-pre-wrap mb-2">
        {formula}
      </pre>
      <div className="text-xs text-slate-600">
        <span className="font-semibold">Example:</span> {example}
      </div>
    </div>
  );
}

// Helper component for calculation rows
function CalcRow({ label, formula, example }: { label: string; formula: string; example: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div className="font-semibold text-slate-900 text-sm">{label}</div>
        <div className="font-mono text-xs text-slate-700 bg-slate-50 px-3 py-1.5 rounded border border-slate-200">
          {formula}
        </div>
      </div>
      <div className="text-xs text-slate-500 mt-2 font-mono">
        💡 {example}
      </div>
    </div>
  );
}
