import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

// Helper: generate next order number using customer prefix
async function generateOrderNumber(customerId: string): Promise<string> {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return `ORD-${Date.now()}`;
  const prefix = customer.prefix || 'ORD';
  const count = await prisma.order.count({ where: { customerId } });
  return `${prefix}-${String(count + 1).padStart(3, '0')}`;
}

export async function GET() {
  const deals = await prisma.deal.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  return NextResponse.json(deals);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const finalStatus = parseInt(body.probability) === 100 ? 'WON' : (body.status || 'OPEN');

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
  if (deal.probability === 100) {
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

  return NextResponse.json({ ...deal, autoOrderCreated }, { status: 201 });
}
