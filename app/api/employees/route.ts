import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function GET() {
  const employees = await prisma.employee.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json(employees);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const employee = await prisma.employee.create({
    data: {
      name: body.name,
      department: body.department,
      email: body.email,
      mobilePhone: body.mobilePhone,
      address: body.address,
    }
  });
  return NextResponse.json(employee, { status: 201 });
}
