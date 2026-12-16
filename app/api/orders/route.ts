import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const orders = await prisma.order.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  return NextResponse.json(orders);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const order = await prisma.order.create({
    data: {
      customerId: body.customerId,
      orderNumber: body.orderNumber || null,
      openDate: new Date(body.openDate),
      closedDate: body.closedDate ? new Date(body.closedDate) : null,
      probability: parseInt(body.probability) || 100,
      totalValue: parseFloat(body.totalValue) || 0,
      description: body.description || '',
      attachmentName: body.attachmentName || null,
      attachmentData: body.attachmentData || null,
    },
    include: { customer: true }
  });
  return NextResponse.json(order, { status: 201 });
}
