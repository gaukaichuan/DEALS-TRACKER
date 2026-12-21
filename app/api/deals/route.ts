import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

async function generateOrderNumber(customerId: string): Promise<string> {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return `ORD-001`;

  const prefix = customer.prefix || 'ORD';
  const count = await prisma.order.count({
    where: { orderNumber: { startsWith: prefix + '-' } }
  });

  return `${prefix}-${String(count + 1).padStart(3, '0')}`;
}

export async function GET() {
  try {
    // Try to load deals with customer details
    const deals = await prisma.deal.findMany({ 
      include: { customer: true }, 
      orderBy: { createdAt: 'desc' } 
    });
    return NextResponse.json(deals);
  } catch (error) {
    console.error("Relation error detected. Loading deals without customer data to prevent crash...", error);
    // Fallback: If a deal is "orphaned" (missing customer), load them anyway so the page doesn't break
    const deals = await prisma.deal.findMany({ 
      orderBy: { createdAt: 'desc' } 
    });
    return NextResponse.json(deals);
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  let finalStatus = body.status || 'OPEN';
  if (parseInt(body.probability) === 100) finalStatus = 'WON';
  else if (parseInt(body.probability) === 0) finalStatus = 'LOST';

  const deal = await prisma.deal.create({
    data: {
      customerId: body.customerId,
      quotationNo: body.quotationNo || null,
      openDate: body.openDate ? new Date(body.openDate) : new Date(),
      projectStartDate: body.projectStartDate ? new Date(body.projectStartDate) : new Date(),
      projectClosedDate: body.projectClosedDate ? new Date(body.projectClosedDate) : null,
      projectDuration: body.projectDuration || null,
      lastMutationDate: new Date(),
      probability: parseInt(body.probability) || 0,
      estimatedRevenue: parseFloat(body.estimatedRevenue) || 0,
      quotationSent: body.quotationSent || false,
      tender: body.tender || false,
      agent: body.agent || null,
      partner: body.partner || null,
      description: body.description || '',
      attachmentPath: body.attachmentPath || null,
      status: finalStatus,
      reason: body.reason || '',
      improvement: body.improvement || '',
    },
    include: { customer: true }
  });

  let autoOrderCreated = false;
  try {
    if (deal.probability === 100 || deal.status === 'WON') {
      const orderNumber = await generateOrderNumber(deal.customerId);
      await prisma.order.create({
        data: {
          dealId: deal.id,
          customerId: deal.customerId,
          orderNumber,
          openDate: deal.openDate,
          closedDate: deal.projectClosedDate || new Date(),
          probability: 100,
          totalValue: deal.estimatedRevenue,
          agent: deal.agent,
          partner: deal.partner,
          description: deal.description || `Order from deal ${deal.quotationNo || deal.id}`,
          attachmentName: deal.attachmentPath || null,
        }
      });
      autoOrderCreated = true;
    }
  } catch (e) {
    console.error("Order creation skipped/failed, but deal saved:", e);
  }

  return NextResponse.json({ ...deal, autoOrderCreated }, { status: 201 });
}
