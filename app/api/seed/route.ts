import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST() {
  try {
    const c1 = await prisma.customer.create({ data: { companyName: 'Acme Corporation', pic: 'John Doe', businessPhone: '+60123456789', email: 'john@acme.com', address: 'KL, Malaysia' } });
    const c2 = await prisma.customer.create({ data: { companyName: 'TechStart Inc.', pic: 'Jane Smith', businessPhone: '+60198765432', email: 'jane@techstart.com', address: 'Penang, Malaysia' } });
    const c3 = await prisma.customer.create({ data: { companyName: 'Global Solutions Ltd', pic: 'Ali Baba', businessPhone: '+601122334455', email: 'ali@global.com', address: 'Johor, Malaysia' } });
    const c4 = await prisma.customer.create({ data: { companyName: 'Innovate Systems', pic: 'Sarah Lee', businessPhone: '+60166778899', email: 'sarah@innovate.com', address: 'Selangor, Malaysia' } });

    await prisma.employee.createMany({ data: [
      { name: 'Jackson Kai', department: 'Sales Management', email: 'jackson@crm.com', mobilePhone: '+60100000001', address: 'HQ' },
      { name: 'Sales Team A', department: 'Sales', email: 'teamA@crm.com', mobilePhone: '+60100000002', address: 'HQ' }
    ]});

    const demoFile = 'data:text/plain;base64,UkVQTEFDRSBUSElTIFdJVEggWU9VUiBSRUFMIEZJTEUu';
    const today = new Date();

    await prisma.deal.createMany({ data: [
      { customerId: c1.id, openDate: today, projectStartDate: today, projectClosedDate: null, probability: 90, estimatedRevenue: 50000, quotationSent: true, contacted: true, rating: 'HOT', description: 'Enterprise license upgrade', poNumber: 'PO-2024-001' },
      { customerId: c2.id, openDate: today, projectStartDate: today, projectClosedDate: null, probability: 85, estimatedRevenue: 35000, quotationSent: true, contacted: true, rating: 'HOT', description: 'Annual maintenance contract', poNumber: 'PO-2024-002' },
      { customerId: c3.id, openDate: today, projectStartDate: today, projectClosedDate: null, probability: 40, estimatedRevenue: 120000, quotationSent: false, contacted: true, rating: 'WARM', description: 'Cloud migration project' },
      { customerId: c4.id, openDate: today, projectStartDate: today, projectClosedDate: null, probability: 10, estimatedRevenue: 15000, quotationSent: false, contacted: false, rating: 'COLD', description: 'Initial consulting retainer' },
      { customerId: c1.id, openDate: today, projectStartDate: today, projectClosedDate: null, probability: 70, estimatedRevenue: 25000, quotationSent: true, contacted: true, rating: 'WARM', description: 'Add-on modules' },
      { customerId: c2.id, openDate: new Date('2024-01-01'), projectStartDate: new Date('2024-01-01'), projectClosedDate: new Date('2024-03-15'), probability: 95, estimatedRevenue: 80000, quotationSent: true, contacted: true, rating: 'HOT', description: 'Signed annual contract', poNumber: 'PO-2024-003', attachmentName: 'signed-contract.txt', attachmentData: demoFile },
      { customerId: c3.id, openDate: new Date('2024-02-01'), projectStartDate: new Date('2024-02-01'), projectClosedDate: new Date('2024-06-20'), probability: 95, estimatedRevenue: 150000, quotationSent: true, contacted: true, rating: 'HOT', description: 'Completed migration project', poNumber: 'PO-2024-004', attachmentName: 'final-report.txt', attachmentData: demoFile },
    ]});

    return NextResponse.json({ success: true, message: 'Sample data loaded!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
