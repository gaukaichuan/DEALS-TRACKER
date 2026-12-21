import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const deals = await prisma.deal.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  const headers = ['Customer', 'Quotation No', 'Status', 'Reason', 'Improvement', 'Open Date', 'Project Start Date', 'Project Duration (Months)', 'Deal Closed Date', 'Probability', 'Estimated Revenue', 'Quotation Sent', 'Tender', 'Agent', 'Partner', 'Description', 'Attachment Path'];
  const rows = deals.map(d => [
    d.customer?.companyName || '',
    d.quotationNo || '',
    d.status,
    d.reason || '',
    d.improvement || '',
    d.openDate.toISOString().split('T')[0],
    d.projectStartDate.toISOString().split('T')[0],
    d.projectDuration || '',
    d.projectClosedDate ? d.projectClosedDate.toISOString().split('T')[0] : '',
    d.probability,
    d.estimatedRevenue,
    d.quotationSent ? 'Yes' : 'No',
    d.tender ? 'Yes' : 'No',
    d.agent || '',
    d.partner || '',
    d.description,
    d.attachmentPath || ''
  ]);
  const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=deals.csv' } });
}
