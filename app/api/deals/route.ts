import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const deals = await prisma.deal.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  return NextResponse.json(deals);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  // Force WON status if probability is 100
  const finalStatus = parseInt(body.probability) === 100 ? 'WON' : (body.status || 'OPEN');

  const deal = await prisma.deal.create({
    data: {
      customerId: body.customerId,
      quotationNo: body.quotationNo || null,
      openDate: body.openDate ? new Date(body.openDate) : new Date(),
      projectStartDate: body.projectStartDate ? new Date(body.projectStartDate) : new Date(),
      projectClosedDate: body.projectClosedDate ? new Date(body.projectClosedDate) : null,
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

  // ✅ Auto-create Order if probability is 100
  let autoOrderCreated = false;
  if (deal.probability === 100) {
    await prisma.order.create({
      data: {
        dealId: deal.id,
        customerId: deal.customerId,
        orderNumber: deal.quotationNo || `ORD-${Date.now()}`,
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
