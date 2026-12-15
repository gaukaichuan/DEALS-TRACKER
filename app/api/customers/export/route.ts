import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic'; // 👈 This fixes the build error

export async function GET() {
  const customers = await prisma.customer.findMany({ orderBy: { createdAt: 'desc' } });
  const headers = ['Company Name', 'PIC', 'Business Phone', 'Email', 'Address'];
  const rows = customers.map(c => [c.companyName, c.pic, c.businessPhone, c.email, c.address]);
  const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=customers.csv' } });
}
