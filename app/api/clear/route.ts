import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    // Delete in order to respect foreign key constraints
    await prisma.order.deleteMany({});
    await prisma.deal.deleteMany({});
    await prisma.contact.deleteMany({});
    await prisma.customer.deleteMany({});
    await prisma.discipline.deleteMany({}); // ✅ Changed from employee to discipline

    return NextResponse.json({ success: true, message: 'All data cleared successfully.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
