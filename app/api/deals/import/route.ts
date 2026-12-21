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
      const projectStartDate = new Date(row['Project Start Date'] || row.projectStartDate || openDate);

      await prisma.deal.create({ 
        data: { 
          customerId: customer.id, 
          quotationNo: row['Quotation No'] || row.quotationNo || '', 
          openDate: openDate,
          projectStartDate: projectStartDate,
          projectClosedDate: (row['Deal Closed Date'] || row.projectClosedDate) ? new Date(row['Deal Closed Date'] || row.projectClosedDate) : null, 
          projectDuration: row['Project Duration (Months)'] || row.projectDuration ? parseInt(row['Project Duration (Months)'] || row.projectDuration) : null,
          lastMutationDate: new Date(),
          probability: parseInt(row.Probability || row.probability) || 0, 
          estimatedRevenue: parseFloat(row['Estimated Revenue'] || row.estimatedRevenue) || 0, 
          quotationSent: (row['Quotation Sent'] || row.quotationSent || '').toLowerCase() === 'yes', 
          tender: (row['Tender'] || row.tender || '').toLowerCase() === 'yes',
          agent: row.Agent || row.agent || null,
          partner: row.Partner || row.partner || null,
          description: row.Description || row.description || '',
          attachmentPath: row['Attachment Path'] || row.attachmentPath || null,
          status: row.Status || row.status || 'OPEN',
          reason: row.Reason || row.reason || null,
          improvement: row.Improvement || row.improvement || null,
        } 
      });
      results.success++;
    } catch (err: any) { results.failed++; results.errors.push(`Row ${i + 2}: ${err.message}`); }
  }
  return NextResponse.json(results);
}
