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
      
      const openDate = new Date(row['Open Date'] || row.openDate || new Date());

      await prisma.order.create({ 
        data: { 
          customerId: customer.id, 
          orderNumber: row['Order Number'] || row.orderNumber || '', 
          openDate: openDate,
          closedDate: (row['Closed Date'] || row.closedDate) ? new Date(row['Closed Date'] || row.closedDate) : null, 
          probability: parseInt(row.Probability || row.probability) || 100, 
          totalValue: parseFloat(row['Total Value'] || row.totalValue) || 0, 
          description: row.Description || row.description || '' 
        } 
      });
      results.success++;
    } catch (err: any) { results.failed++; results.errors.push(`Row ${i + 2}: ${err.message}`); }
  }
  return NextResponse.json(results);
}
