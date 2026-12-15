import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const deals = await prisma.deal.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  const headers = ['Customer', 'PO Number', 'Open Date', 'Deal Closed Date', 'Probability', 'Estimated Revenue', 'Quotation Sent', 'Contacted', 'Description', 'Attachment Name'];
  const rows = deals.map(d => [
    d.customer?.companyName || '', 
    d.poNumber || '', 
    d.openDate.toISOString().split('T')[0], 
    d.projectClosedDate ? d.projectClosedDate.toISOString().split('T')[0] : '', 
    d.probability, 
    d.estimatedRevenue, 
    d.quotationSent ? 'Yes' : 'No',
    d.contacted ? 'Yes' : 'No',
    d.description, 
    d.attachmentName || ''
  ]);
  const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=deals.csv' } });
}
