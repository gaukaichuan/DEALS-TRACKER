import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

// ---- Element-Based Probability Formula ----
function calcElementProb(d: any): number {
  let p = 0;
  // Base Rating
  if (d.rating === 'HOT') p += 50;
  else if (d.rating === 'WARM') p += 30;
  else p += 10; // COLD

  // Checklist Elements
  if (d.contacted) p += 10;
  if (d.quotationSent) p += 10;
  if (d.poNumber && String(d.poNumber).trim() !== '') p += 15;
  if (d.attachmentName && String(d.attachmentName).trim() !== '') p += 10;

  return Math.min(95, p); // Cap at 95%
}

export async function POST() {
  try {
    const deals = await prisma.deal.findMany();
    let updated = 0;
    for (const d of deals) {
      const p = calcElementProb(d);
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
