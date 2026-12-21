import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

async function generateOrderNumber(customerId: string): Promise<string> {
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return `ORD-${Date.now()}`;
  const prefix = customer.prefix || 'ORD';
  const count = await prisma.order.count({ where: { customerId } });
  return `${prefix}-${String(count + 1).padStart(3, '0')}`;
}

export async function GET() {
  const orders = await prisma.order.findMany({ include: { customer: true }, orderBy: { createdAt: 'desc' } });
  return NextResponse.json(orders);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  // Auto-generate orderNumber if not provided
  let orderNumber = body.orderNumber || null;
  if (!orderNumber && body.customerId) {
    orderNumber = await generateOrderNumber(body.customerId);
  }

  const order = await prisma.order.create({
    data: {
      customerId: body.customerId,
      orderNumber: orderNumber,
      openDate: body.openDate ? new Date(body.openDate) : new Date(),
      closedDate: body.closedDate ? new Date(body.closedDate) : null,
      probability: parseInt(body.probability) || 100,
      totalValue: parseFloat(body.totalValue) || 0,
      agent: body.agent || null,
      partner: body.partner || null,
      description: body.description || '',
      attachmentName: body.attachmentName || null,
      attachmentData: body.attachmentData || null,
    },
    include: { customer: true }
  });
  return NextResponse.json(order, { status: 201 });
}
