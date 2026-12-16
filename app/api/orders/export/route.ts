import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const orders = await prisma.order.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  const headers = ['Customer', 'Order Number', 'Open Date', 'Closed Date', 'Total Value', 'Description', 'Attachment Name'];
  const rows = orders.map(o => [
    o.customer?.companyName || '',
    o.orderNumber || '',
    o.openDate.toISOString().split('T')[0],
    o.closedDate ? o.closedDate.toISOString().split('T')[0] : '',
    o.totalValue,
    o.description,
    o.attachmentName || ''
  ]);
  const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=orders.csv' } });
}
