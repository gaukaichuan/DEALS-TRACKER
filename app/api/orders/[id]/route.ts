import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const updated = await prisma.order.update({
      where: { id: params.id },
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
      include: { customer: true },
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.order.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  }
}
