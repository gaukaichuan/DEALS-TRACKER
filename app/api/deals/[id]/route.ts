import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const updated = await prisma.deal.update({
      where: { id: params.id },
      data: {
        customerId: body.customerId,
        quotationNo: body.quotationNo || null,
        openDate: new Date(body.openDate),
        projectStartDate: body.projectStartDate ? new Date(body.projectStartDate) : new Date(body.openDate),
        projectClosedDate: body.projectClosedDate ? new Date(body.projectClosedDate) : null,
        lastMutationDate: new Date(),
        probability: parseInt(body.probability) || 0,
        estimatedRevenue: parseFloat(body.estimatedRevenue) || 0,
        quotationSent: body.quotationSent,
        tender: body.tender,
        agent: body.agent || null,
        partner: body.partner || null,
        description: body.description || '',
        attachmentPath: body.attachmentPath || null,
        status: body.status || 'OPEN',
        reason: body.reason || null,
        improvement: body.improvement || null,
      },
      include: { customer: true },
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update deal' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.deal.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete deal' }, { status: 500 });
  }
}
