import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  const body = await request.json();
  const results = { success: 0, failed: 0, errors: [] as string[] };
  for (let i = 0; i < body.data.length; i++) {
    const row = body.data[i];
    try {
      await prisma.customer.create({ 
        data: { 
          companyName: row['Company Name'] || row.companyName, 
          prefix: row.Prefix || row.prefix || null,
          pic: row.PIC || row.pic || '', 
          businessPhone: row['Business Phone'] || row.businessPhone || '', 
          role: row['Role of PIC'] || row.role || '',
          country: row.Country || row.country || null,
          address: row.Address || row.address || '' 
        } 
      });
      results.success++;
    } catch (err: any) { results.failed++; results.errors.push(`Row ${i + 2}: ${err.message}`); }
  }
  return NextResponse.json(results);
}
