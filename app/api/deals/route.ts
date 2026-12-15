import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function GET() {
  const deals = await prisma.deal.findMany({
    include: { customer: true },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(deals);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const deal = await prisma.deal.create({
      data: {
        customerId: body.customerId,
        openDate: new Date(body.openDate),
        projectStartDate: new Date(body.projectStartDate),
        projectClosedDate: body.projectClosedDate ? new Date(body.projectClosedDate) : null,
        probability: parseInt(body.probability),
        estimatedRevenue: parseFloat(body.estimatedRevenue),
        quotationSent: body.quotationSent === true || body.quotationSent === 'on',
        rating: body.rating,
        description: body.description,
      },
      include: { customer: true },
    });
    return NextResponse.json(deal, { status: 201 });
  } catch (error) {
    console.error('Deal create error:', error);
    return NextResponse.json({ error: 'Failed to create deal' }, { status: 500 });
  }
}
