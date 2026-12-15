import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  const body = await request.json();
  const results = { success: 0, failed: 0, errors: [] as string[] };
  for (let i = 0; i < body.data.length; i++) {
    const row = body.data[i];
    try {
      const customer = await prisma.customer.findFirst({ where: { companyName: row.Customer || row.customer } });
      if (!customer) { results.failed++; results.errors.push(`Row ${i + 2}: Customer "${row.Customer}" not found`); continue; }
      await prisma.deal.create({ data: { customerId: customer.id, poNumber: row['PO Number'] || row.poNumber || '', openDate: new Date(row['Open Date'] || row.openDate), projectStartDate: new Date(row['Project Start'] || row.projectStartDate), projectClosedDate: row['Project Closed'] ? new Date(row['Project Closed']) : null, probability: parseInt(row.Probability || row.probability) || 0, estimatedRevenue: parseFloat(row['Estimated Revenue'] || row.estimatedRevenue) || 0, quotationSent: (row['Quotation Sent'] || row.quotationSent || '').toLowerCase() === 'yes', rating: row.Rating || row.rating || 'COLD', description: row.Description || row.description || '' } });
      results.success++;
    } catch (err: any) { results.failed++; results.errors.push(`Row ${i + 2}: ${err.message}`); }
  }
  return NextResponse.json(results);
}
