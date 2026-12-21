import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST() {
  try {
    // Delete in specific order to respect foreign key constraints
    await prisma.order.deleteMany({});
    await prisma.deal.deleteMany({});
    await prisma.contact.deleteMany({});
    await prisma.customer.deleteMany({});
    await prisma.employee.deleteMany({});

    return NextResponse.json({ success: true, message: 'All data cleared successfully.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
