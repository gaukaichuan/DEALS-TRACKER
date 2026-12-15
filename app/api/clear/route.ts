import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST() {
  try {
    // Delete in order to respect foreign key constraints
    await prisma.deal.deleteMany({});
    await prisma.customer.deleteMany({});
    await prisma.employee.deleteMany({});
    
    return NextResponse.json({ success: true, message: 'All data cleared!' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to clear data' }, { status: 500 });
  }
}
