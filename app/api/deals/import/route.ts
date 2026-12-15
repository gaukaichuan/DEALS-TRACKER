import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  const body = await request.json();
  const results = { success: 0, failed: 0, errors: [] as string[] };
  for (let i = 0; i < body.data.length; i++) {
    const row = body.data[i];
    try {
      const customer = await prisma.customer.findFirst({ where: { companyName: row.Customer || row.customer } });
      if (!customer) { results.failed++; results.errors.push(`Row ${i + 2}: Customer "${row.Customer}" not found`); continue; }
      
      // Auto-calculate probability based on the imported closed date
      let prob = 20;
      if (row['Deal Closed Date'] || row.projectClosedDate) {
        const today = new Date(); today.setHours(0,0,0,0);
        const daysLeft = Math.ceil((new Date(row['Deal Closed Date'] || row.projectClosedDate).getTime() - today.getTime()) / 86400000);
        prob = Math.round(Math.min(95, Math.max(15, 95 - 0.5 * daysLeft)));
      }

      const openDate = new Date(row['Open Date'] || row.openDate || new Date());

      await prisma.deal.create({ 
        data: { 
          customerId: customer.id, 
          poNumber: row['PO Number'] || row.poNumber || '', 
          openDate: openDate,
          projectStartDate: openDate, // 👈 FIX: mirror openDate since we removed project start from UI
          projectClosedDate: (row['Deal Closed Date'] || row.projectClosedDate) ? new Date(row['Deal Closed Date'] || row.projectClosedDate) : null, 
          probability: parseInt(row.Probability || row.probability) || prob, 
          estimatedRevenue: parseFloat(row['Estimated Revenue'] || row.estimatedRevenue) || 0, 
          quotationSent: (row['Quotation Sent'] || row.quotationSent || '').toLowerCase() === 'yes', 
          contacted: (row['Contacted'] || row.contacted || '').toLowerCase() === 'yes', // 👈 NEW
          rating: row.Rating || row.rating || 'COLD', 
          description: row.Description || row.description || '' 
        } 
      });
      results.success++;
    } catch (err: any) { results.failed++; results.errors.push(`Row ${i + 2}: ${err.message}`); }
  }
  return NextResponse.json(results);
}
