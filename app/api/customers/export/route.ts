import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const customers = await prisma.customer.findMany({
    include: { contacts: true },
    orderBy: { createdAt: 'desc' }
  });
  const headers = ['Company Name', 'Prefix', 'Primary Contact (PIC)', 'Role of PIC', 'Business Phone', 'Country', 'Address', 'Total Contacts'];
  const rows = customers.map(c => [
    c.companyName,
    c.prefix || '',
    c.pic || '',
    c.role || '',
    c.businessPhone || '',
    c.country || '',
    c.address || '',
    c.contacts?.length || 0
  ]);
  const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=customers.csv' } });
}
