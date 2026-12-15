import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  const body = await request.json();
  const results = { success: 0, failed: 0, errors: [] as string[] };
  for (let i = 0; i < body.data.length; i++) {
    const row = body.data[i];
    try {
      await prisma.employee.create({ data: { name: row.Name || row.name, department: row.Department || row.department || '', email: row.Email || row.email, mobilePhone: row['Mobile Phone'] || row.mobilePhone || '', address: row.Address || row.address || '' } });
      results.success++;
    } catch (err: any) { results.failed++; results.errors.push(`Row ${i + 2}: ${err.message}`); }
  }
  return NextResponse.json(results);
}
