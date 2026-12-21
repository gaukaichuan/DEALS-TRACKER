import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const customerId = searchParams.get('customerId');
  if (!customerId) return NextResponse.json({ error: 'customerId required' }, { status: 400 });

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });

  const prefix = customer.prefix || 'ORD';

  // Count orders that start with this specific prefix
  const count = await prisma.order.count({
    where: { orderNumber: { startsWith: prefix + '-' } }
  });

  const nextNum = count + 1;
  const orderNumber = `${prefix}-${String(nextNum).padStart(3, '0')}`;

  return NextResponse.json({ orderNumber, prefix, nextNum });
}
