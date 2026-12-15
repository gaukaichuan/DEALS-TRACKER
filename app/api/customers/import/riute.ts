import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  const body = await request.json();
  const results = { success: 0, failed: 0, errors: [] as string[] };
  for (let i = 0; i < body.data.length; i++) {
    const row = body.data[i];
    try {
      await prisma.customer.create({ data: { companyName: row['Company Name'] || row.companyName, pic: row.PIC || row.pic || '', businessPhone: row['Business Phone'] || row.businessPhone || '', email: row.Email || row.email, address: row.Address || row.address || '' } });
      results.success++;
    } catch (err: any) { results.failed++; results.errors.push(`Row ${i + 2}: ${err.message}`); }
  }
  return NextResponse.json(results);
}
