import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const disciplines = await prisma.discipline.findMany({ 
      orderBy: { createdAt: 'desc' } 
    });
    return NextResponse.json(disciplines);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch disciplines' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const discipline = await prisma.discipline.create({
      data: {
        title: body.title,
        leaderName: body.leaderName,
        code: body.code,
      }
    });
    return NextResponse.json(discipline, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create discipline' }, { status: 500 });
  }
}
