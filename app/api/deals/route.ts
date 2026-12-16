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
      contacted: body.contacted || false,
      tender: body.tender || false,
      agent: body.agent || null,
      partner: body.partner || null,
      description: body.description || '',
      attachmentName: body.attachmentName || null,
      attachmentData: body.attachmentData || null,
    },
    include: { customer: true }
  });
  return NextResponse.json(deal, { status: 201 });
}
