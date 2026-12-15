import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const deals = await prisma.deal.findMany();
    return NextResponse.json({ success: true, total: deals.length, updated: 0, message: 'Probability is now manually set per deal.' });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
