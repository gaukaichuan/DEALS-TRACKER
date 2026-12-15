import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get('target') || 'CUSTOMER';
  const fields = await prisma.customField.findMany({ where: { target } });
  return NextResponse.json(fields);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const field = await prisma.customField.create({ data: body });
  return NextResponse.json(field);
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  await prisma.customField.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
