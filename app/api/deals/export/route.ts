import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const deals = await prisma.deal.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  const headers = ['Customer', 'Quotation No', 'Open Date', 'Project Start Date', 'Deal Closed Date', 'Last Mutation Date', 'Probability', 'Estimated Revenue', 'Quotation Sent', 'Contacted', 'Tender', 'Agent', 'Partner', 'Description', 'Attachment Name'];
  const rows = deals.map(d => [
    d.customer?.companyName || '',
    d.quotationNo || '',
    d.openDate.toISOString().split('T')[0],
    d.projectStartDate.toISOString().split('T')[0],
    d.projectClosedDate ? d.projectClosedDate.toISOString().split('T')[0] : '',
    d.lastMutationDate ? d.lastMutationDate.toISOString().split('T')[0] : '',
    d.probability,
    d.estimatedRevenue,
    d.quotationSent ? 'Yes' : 'No',
    d.contacted ? 'Yes' : 'No',
    d.tender ? 'Yes' : 'No',
    d.agent || '',
    d.partner || '',
    d.description,
    d.attachmentName || ''
  ]);
  const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=deals.csv' } });
}
