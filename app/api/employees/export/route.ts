import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic'; // 👈 This fixes the build error

export async function GET() {
  const employees = await prisma.employee.findMany({ orderBy: { createdAt: 'desc' } });
  const headers = ['Name', 'Department', 'Email', 'Mobile Phone', 'Address'];
  const rows = employees.map(e => [e.name, e.department, e.email, e.mobilePhone, e.address]);
  const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=employees.csv' } });
}
