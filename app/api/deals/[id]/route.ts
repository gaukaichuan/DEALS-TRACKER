import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    
    // Force WON status if probability is 100
    const finalStatus = parseInt(body.probability) === 100 ? 'WON' : (body.status || 'OPEN');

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
        status: finalStatus,
        reason: body.reason || '',
        improvement: body.improvement || '',
      },
      include: { customer: true },
    });

    // ✅ Auto-create or update Order if probability is 100
    let autoOrderCreated = false;
    let autoOrderUpdated = false;
    if (updated.probability === 100) {
      const existingOrder = await prisma.order.findUnique({ where: { dealId: updated.id } });
      if (existingOrder) {
        await prisma.order.update({
          where: { dealId: updated.id },
          data: {
            customerId: updated.customerId,
            orderNumber: updated.quotationNo || existingOrder.orderNumber,
            openDate: updated.openDate,
            closedDate: updated.projectClosedDate || new Date(),
            totalValue: updated.estimatedRevenue,
            agent: updated.agent,
            partner: updated.partner,
            description: updated.description || `Order from deal ${updated.quotationNo || updated.id}`,
            attachmentName: updated.attachmentPath || null,
          }
        });
        autoOrderUpdated = true;
      } else {
        await prisma.order.create({
          data: {
            dealId: updated.id,
            customerId: updated.customerId,
            orderNumber: updated.quotationNo || `ORD-${Date.now()}`,
            openDate: updated.openDate,
            closedDate: updated.projectClosedDate || new Date(),
            probability: 100,
            totalValue: updated.estimatedRevenue,
            agent: updated.agent,
            partner: updated.partner,
            description: updated.description || `Order from deal ${updated.quotationNo || updated.id}`,
            attachmentName: updated.attachmentPath || null,
          }
        });
        autoOrderCreated = true;
      }
    }

    return NextResponse.json({ ...updated, autoOrderCreated, autoOrderUpdated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update deal' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Also delete linked order if exists
    await prisma.order.deleteMany({ where: { dealId: params.id } });
    await prisma.deal.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete deal' }, { status: 500 });
  }
}
