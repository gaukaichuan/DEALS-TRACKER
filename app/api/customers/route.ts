import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  const customers = await prisma.customer.findMany({
    include: { contacts: { orderBy: { isPrimary: 'desc' } } },
    orderBy: { createdAt: 'desc' }
  });
  return NextResponse.json(customers);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const contacts = body.contacts || [];
  const primaryContact = contacts.find((c: any) => c.isPrimary) || contacts[0];

  const customer = await prisma.customer.create({
    data: {
      companyName: body.companyName,
      prefix: body.prefix || null,
      pic: primaryContact?.name || body.pic || '',
      businessPhone: body.businessPhone || primaryContact?.phone || '',
      address: body.address || '',
      role: body.role || '',
      country: body.country || null, // ✅ Added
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

  return NextResponse.json(customer, { status: 201 });
}
