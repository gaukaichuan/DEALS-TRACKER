import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST() {
  try {
    const c1 = await prisma.customer.create({ data: { companyName: 'Acme Corporation', pic: 'John Doe', businessPhone: '+60123456789', email: 'john@acme.com', address: 'KL, Malaysia' } });
    const c2 = await prisma.customer.create({ data: { companyName: 'TechStart Inc.', pic: 'Jane Smith', businessPhone: '+60198765432', email: 'jane@techstart.com', address: 'Penang, Malaysia' } });
    const c3 = await prisma.customer.create({ data: { companyName: 'Global Solutions Ltd', pic: 'Ali Baba', businessPhone: '+601122334455', email: 'ali@global.com', address: 'Johor, Malaysia' } });
    const c4 = await prisma.customer.create({ data: { companyName: 'Innovate Systems', pic: 'Sarah Lee', businessPhone: '+60166778899', email: 'sarah@innovate.com', address: 'Selangor, Malaysia' } });
    const c5 = await prisma.customer.create({ data: { companyName: 'Nexus Digital', pic: 'Mike Tan', businessPhone: '+60177889900', email: 'mike@nexus.com', address: 'KL, Malaysia' } });

    await prisma.employee.createMany({ data: [
      { name: 'Jackson Kai', department: 'Sales Management', email: 'jackson@crm.com', mobilePhone: '+60100000001', address: 'HQ' },
      { name: 'Sales Team A', department: 'Sales', email: 'teamA@crm.com', mobilePhone: '+60100000002', address: 'HQ' }
    ]});

    const demoFile = 'data:text/plain;base64,UkVQTEFDRSBUSElTIFdJVEggWU9VUiBSRUFMIEZJTEUu';
    const today = new Date();

    // Deals (using quotationNo, tender, agent, partner, lastMutationDate)
    await prisma.deal.createMany({ data: [
      { customerId: c1.id, quotationNo: 'QT-2026-001', openDate: new Date('2026-09-01'), projectStartDate: new Date('2026-09-01'), projectClosedDate: new Date('2026-11-01'), lastMutationDate: new Date('2026-11-01'), probability: 90, estimatedRevenue: 50000, quotationSent: true, contacted: true, tender: true, agent: 'Agent A', partner: 'Partner X', description: 'Enterprise license upgrade - OVERDUE' },
      { customerId: c3.id, quotationNo: 'QT-2026-002', openDate: new Date('2026-08-15'), projectStartDate: new Date('2026-08-15'), projectClosedDate: new Date('2026-10-20'), lastMutationDate: new Date('2026-10-20'), probability: 40, estimatedRevenue: 120000, quotationSent: false, contacted: true, tender: false, agent: null, partner: null, description: 'Cloud migration - OVERDUE' },
      { customerId: c2.id, quotationNo: 'QT-2026-003', openDate: new Date('2026-11-15'), projectStartDate: new Date('2026-11-15'), projectClosedDate: new Date('2026-12-28'), lastMutationDate: new Date('2026-12-10'), probability: 75, estimatedRevenue: 35000, quotationSent: true, contacted: true, tender: true, agent: 'Agent B', partner: 'Partner Y', description: 'Annual maintenance contract', attachmentName: 'proposal.pdf', attachmentData: demoFile },
      { customerId: c5.id, quotationNo: 'QT-2026-004', openDate: new Date('2026-12-01'), projectStartDate: new Date('2026-12-01'), projectClosedDate: new Date('2027-01-10'), lastMutationDate: new Date('2026-12-01'), probability: 50, estimatedRevenue: 28000, quotationSent: true, contacted: false, tender: false, agent: null, partner: null, description: 'Digital transformation consulting' },
      { customerId: c4.id, quotationNo: 'QT-2026-005', openDate: new Date('2026-10-01'), projectStartDate: new Date('2026-10-01'), projectClosedDate: new Date('2027-02-15'), lastMutationDate: new Date('2026-12-15'), probability: 60, estimatedRevenue: 85000, quotationSent: true, contacted: true, tender: true, agent: 'Agent C', partner: null, description: 'ERP implementation phase 1' },
      { customerId: c1.id, quotationNo: 'QT-2026-006', openDate: new Date('2026-11-20'), projectStartDate: new Date('2026-11-20'), projectClosedDate: new Date('2027-03-01'), lastMutationDate: new Date('2026-11-20'), probability: 30, estimatedRevenue: 45000, quotationSent: false, contacted: true, tender: false, agent: null, partner: null, description: 'Add-on modules expansion' },
      { customerId: c2.id, quotationNo: 'QT-2026-007', openDate: new Date('2026-12-10'), projectStartDate: new Date('2026-12-10'), projectClosedDate: new Date('2027-08-01'), lastMutationDate: new Date('2026-12-10'), probability: 20, estimatedRevenue: 15000, quotationSent: false, contacted: false, tender: false, agent: null, partner: null, description: 'Initial consulting retainer' },
      { customerId: c3.id, quotationNo: 'QT-2026-008', openDate: today, projectStartDate: today, projectClosedDate: null, lastMutationDate: today, probability: 10, estimatedRevenue: 200000, quotationSent: false, contacted: false, tender: true, agent: 'Agent D', partner: 'Partner Z', description: 'Large scale infrastructure project (no target date)' },
      { customerId: c5.id, quotationNo: 'QT-2026-009', openDate: today, projectStartDate: today, projectClosedDate: null, lastMutationDate: today, probability: 50, estimatedRevenue: 62000, quotationSent: true, contacted: true, tender: false, agent: null, partner: null, description: 'Website redesign project' },
    ]});

    // Orders
    await prisma.order.createMany({ data: [
      { customerId: c1.id, orderNumber: 'ORD-2024-001', openDate: new Date('2024-01-15'), closedDate: new Date('2024-03-15'), probability: 100, totalValue: 50000, description: 'Enterprise license - confirmed order', attachmentName: 'order-contract.pdf', attachmentData: demoFile },
      { customerId: c2.id, orderNumber: 'ORD-2024-002', openDate: new Date('2024-02-01'), closedDate: null, probability: 100, totalValue: 35000, description: 'Annual maintenance - ongoing order' },
      { customerId: c3.id, orderNumber: 'ORD-2024-003', openDate: new Date('2024-03-10'), closedDate: new Date('2024-06-20'), probability: 100, totalValue: 120000, description: 'Cloud migration project - completed' },
    ]});

    return NextResponse.json({ success: true, message: 'Sample data loaded with all forecast types!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
