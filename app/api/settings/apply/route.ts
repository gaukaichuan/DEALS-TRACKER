import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

function getProbFromStage(stage: string, hasClosedDate: boolean): number {
  if (hasClosedDate) return 100;
  switch (stage) {
    case 'QUALIFIED': return 30;
    case 'PROPOSAL': return 60;
    case 'NEGOTIATION': return 85;
    case 'CLOSED_WON': return 100;
    case 'PROSPECTING':
    default: return 10;
  }
}

export async function POST() {
  try {
    const deals = await prisma.deal.findMany();
    let updated = 0;
    for (const d of deals) {
      const p = getProbFromStage(d.stage, !!d.projectClosedDate);
      if (p !== d.probability) {
        await prisma.deal.update({ where: { id: d.id }, data: { probability: p } });
        updated++;
      }
    }
    return NextResponse.json({ success: true, total: deals.length, updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
