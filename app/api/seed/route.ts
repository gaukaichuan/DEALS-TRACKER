import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST() {
  try {
    // Customers
    const c1 = await prisma.customer.create({ data: { companyName: 'Acme Corporation', pic: 'John Doe', businessPhone: '+60123456789', email: 'john@acme.com', address: 'KL, Malaysia' } });
    const c2 = await prisma.customer.create({ data: { companyName: 'TechStart Inc.', pic: 'Jane Smith', businessPhone: '+60198765432', email: 'jane@techstart.com', address: 'Penang, Malaysia' } });
    const c3 = await prisma.customer.create({ data: { companyName: 'Global Solutions Ltd', pic: 'Ali Baba', businessPhone: '+601122334455', email: 'ali@global.com', address: 'Johor, Malaysia' } });
    const c4 = await prisma.customer.create({ data: { companyName: 'Innovate Systems', pic: 'Sarah Lee', businessPhone: '+60166778899', email: 'sarah@innovate.com', address: 'Selangor, Malaysia' } });
    const c5 = await prisma.customer.create({ data: { companyName: 'Nexus Digital', pic: 'Mike Tan', businessPhone: '+60177889900', email: 'mike@nexus.com', address: 'KL, Malaysia' } });

      // Sample Orders (converted from deals)
    await prisma.order.createMany({ data: [
      { customerId: c1.id, orderNumber: 'ORD-2024-001', openDate: new Date('2024-01-15'), closedDate: new Date('2024-03-15'), probability: 100, totalValue: 50000, description: 'Enterprise license - confirmed order', attachmentName: 'order-contract.pdf', attachmentData: demoFile },
      { customerId: c2.id, orderNumber: 'ORD-2024-002', openDate: new Date('2024-02-01'), closedDate: null, probability: 100, totalValue: 35000, description: 'Annual maintenance - ongoing order' },
      { customerId: c3.id, orderNumber: 'ORD-2024-003', openDate: new Date('2024-03-10'), closedDate: new Date('2024-06-20'), probability: 100, totalValue: 120000, description: 'Cloud migration project - completed' },
    ]});

    
    // Employees
    await prisma.employee.createMany({ data: [
      { name: 'Jackson Kai', department: 'Sales Management', email: 'jackson@crm.com', mobilePhone: '+60100000001', address: 'HQ' },
      { name: 'Sales Team A', department: 'Sales', email: 'teamA@crm.com', mobilePhone: '+60100000002', address: 'HQ' }
    ]});

    const demoFile = 'data:text/plain;base64,UkVQTEFDRSBUSElTIFdJVEggWU9VUiBSRUFMIEZJTEUu';
    const today = new Date();

    await prisma.deal.createMany({ data: [
      // 🔴 OVERDUE (closed date in the past)
      { customerId: c1.id, openDate: new Date('2026-09-01'), projectStartDate: new Date('2026-09-01'), projectClosedDate: new Date('2026-11-01'), probability: 90, estimatedRevenue: 50000, quotationSent: true, contacted: true, description: 'Enterprise license upgrade - OVERDUE', poNumber: 'PO-2026-001' },
      { customerId: c3.id, openDate: new Date('2026-08-15'), projectStartDate: new Date('2026-08-15'), projectClosedDate: new Date('2026-10-20'), probability: 40, estimatedRevenue: 120000, quotationSent: false, contacted: true, description: 'Cloud migration - OVERDUE' },

      // ⏳ NEXT 30 DAYS (within 30 days from today)
      { customerId: c2.id, openDate: new Date('2026-11-15'), projectStartDate: new Date('2026-11-15'), projectClosedDate: new Date('2026-12-28'), probability: 75, estimatedRevenue: 35000, quotationSent: true, contacted: true, description: 'Annual maintenance contract', poNumber: 'PO-2026-002', attachmentName: 'proposal.pdf', attachmentData: demoFile },
      { customerId: c5.id, openDate: new Date('2026-12-01'), projectStartDate: new Date('2026-12-01'), projectClosedDate: new Date('2027-01-10'), probability: 50, estimatedRevenue: 28000, quotationSent: true, contacted: false, description: 'Digital transformation consulting' },

      // 🗓️ NEXT 90 DAYS (31-90 days from today)
      { customerId: c4.id, openDate: new Date('2026-10-01'), projectStartDate: new Date('2026-10-01'), projectClosedDate: new Date('2027-02-15'), probability: 60, estimatedRevenue: 85000, quotationSent: true, contacted: true, description: 'ERP implementation phase 1', poNumber: 'PO-2026-003' },
      { customerId: c1.id, openDate: new Date('2026-11-20'), projectStartDate: new Date('2026-11-20'), projectClosedDate: new Date('2027-03-01'), probability: 30, estimatedRevenue: 45000, quotationSent: false, contacted: true, description: 'Add-on modules expansion' },

      // 🔭 FUTURE (>90 days or no date)
      { customerId: c2.id, openDate: new Date('2026-12-10'), projectStartDate: new Date('2026-12-10'), projectClosedDate: new Date('2027-08-01'), probability: 20, estimatedRevenue: 15000, quotationSent: false, contacted: false, description: 'Initial consulting retainer' },
      { customerId: c3.id, openDate: today, projectStartDate: today, projectClosedDate: null, probability: 10, estimatedRevenue: 200000, quotationSent: false, contacted: false, description: 'Large scale infrastructure project (no target date)' },
      { customerId: c5.id, openDate: today, projectStartDate: today, projectClosedDate: null, probability: 50, estimatedRevenue: 62000, quotationSent: true, contacted: true, description: 'Website redesign project' },
    ]});

    return NextResponse.json({ success: true, message: 'Sample data loaded with all forecast types!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
