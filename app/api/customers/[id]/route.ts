import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
    include: { contacts: { orderBy: { isPrimary: 'desc' } } }
  });
  if (!customer) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(customer);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const contacts = body.contacts || [];
    const primaryContact = contacts.find((c: any) => c.isPrimary) || contacts[0];

    // Delete existing contacts and recreate
    await prisma.contact.deleteMany({ where: { customerId: params.id } });

    const customer = await prisma.customer.update({
      where: { id: params.id },
      data: {
        companyName: body.companyName,
        pic: primaryContact?.name || body.pic || '',
        businessPhone: body.businessPhone || primaryContact?.phone || '',
        email: body.email,
        address: body.address || '',
        contacts: {
          create: contacts.map((c: any) => ({
            name: c.name,
            phone: c.phone || null,
            email: c.email || null,
            position: c.position || null,
            isPrimary: c.isPrimary || false,
          }))
        }
      },
      include: { contacts: true }
    });

    return NextResponse.json(customer);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Contacts will be cascade-deleted via schema
    await prisma.customer.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete customer' }, { status: 500 });
  }
}
