import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function GET() {
  const customers = await prisma.customer.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json(customers);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const customer = await prisma.customer.create({
    data: {
      companyName: body.companyName,
      pic: body.pic,
      businessPhone: body.businessPhone,
      address: body.address,
      email: body.email,
      customData: body.customData || {}, // Save custom columns here
    }
  });
  return NextResponse.json(customer, { status: 201 });
}
