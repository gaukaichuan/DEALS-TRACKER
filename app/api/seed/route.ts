import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST() {
  try {
    const c1 = await prisma.customer.create({ data: { companyName: 'Acme Corporation', prefix: 'ACM', pic: 'John Doe', businessPhone: '+60123456789', address: 'KL, Malaysia', role: 'Procurement Manager' } });
    const c2 = await prisma.customer.create({ data: { companyName: 'TechStart Inc.', prefix: 'TCH', pic: 'Jane Smith', businessPhone: '+60198765432', address: 'Penang, Malaysia', role: 'IT Director' } });
    const c3 = await prisma.customer.create({ data: { companyName: 'Global Solutions Ltd', prefix: 'GSL', pic: 'Ali Baba', businessPhone: '+601122334455', address: 'Johor, Malaysia', role: 'Operations Head' } });
    const c4 = await prisma.customer.create({ data: { companyName: 'Innovate Systems', prefix: 'INS', pic: 'Sarah Lee', businessPhone: '+60166778899', address: 'Selangor, Malaysia', role: 'Finance Lead' } });
    const c5 = await prisma.customer.create({ data: { companyName: 'Nexus Digital', prefix: 'NXD', pic: 'Mike Tan', businessPhone: '+60177889900', address: 'KL, Malaysia', role: 'Marketing Head' } });

    const demoFile = 'https://example.com/sample-proposal.pdf';
    const today = new Date();

    await prisma.deal.createMany({ data: [
      { customerId: c1.id, quotationNo: 'QT-2026-001', openDate: new Date('2026-09-01'), projectStartDate: new Date('2026-09-01'), projectClosedDate: new Date('2026-11-01'), projectDuration: 2, lastMutationDate: new Date('2026-11-01'), probability: 100, estimatedRevenue: 50000, quotationSent: true, tender: true, agent: 'Agent A', partner: 'Partner X', description: 'Enterprise license upgrade', attachmentPath: demoFile, status: 'WON', reason: '', improvement: '' },
      { customerId: c3.id, quotationNo: 'QT-2026-002', openDate: new Date('2026-08-15'), projectStartDate: new Date('2026-08-15'), projectClosedDate: new Date('2026-10-20'), projectDuration: 2, lastMutationDate: new Date('2026-10-20'), probability: 25, estimatedRevenue: 120000, quotationSent: false, tender: false, agent: null, partner: null, description: 'Cloud migration - lost to competitor', attachmentPath: null, status: 'LOST', reason: 'Competitor offered lower price', improvement: 'Need to review pricing strategy for large projects' },
      { customerId: c2.id, quotationNo: 'QT-2026-003', openDate: new Date('2026-11-15'), projectStartDate: new Date('2026-11-15'), projectClosedDate: new Date('2026-12-28'), projectDuration: 1, lastMutationDate: new Date('2026-12-10'), probability: 75, estimatedRevenue: 35000, quotationSent: true, tender: true, agent: 'Agent B', partner: 'Partner Y', description: 'Annual maintenance contract', attachmentPath: demoFile, status: 'OPEN', reason: '', improvement: '' },
      { customerId: c5.id, quotationNo: 'QT-2026-004', openDate: new Date('2026-12-01'), projectStartDate: new Date('2026-12-01'), projectClosedDate: new Date('2027-01-10'), projectDuration: 1, lastMutationDate: new Date('2026-12-01'), probability: 50, estimatedRevenue: 28000, quotationSent: true, tender: false, agent: null, partner: null, description: 'Digital transformation consulting', attachmentPath: null, status: 'OPEN', reason: '', improvement: '' },
      { customerId: c4.id, quotationNo: 'QT-2026-005', openDate: new Date('2026-10-01'), projectStartDate: new Date('2026-10-01'), projectClosedDate: new Date('2027-02-15'), projectDuration: 4, lastMutationDate: new Date('2026-12-15'), probability: 50, estimatedRevenue: 85000, quotationSent: true, tender: true, agent: 'Agent C', partner: null, description: 'ERP implementation phase 1', attachmentPath: null, status: 'OPEN', reason: '', improvement: '' },
      { customerId: c1.id, quotationNo: 'QT-2026-006', openDate: new Date('2026-11-20'), projectStartDate: new Date('2026-11-20'), projectClosedDate: new Date('2027-03-01'), projectDuration: 3, lastMutationDate: new Date('2026-11-20'), probability: 25, estimatedRevenue: 45000, quotationSent: false, tender: false, agent: null, partner: null, description: 'Add-on modules expansion', attachmentPath: null, status: 'CANCEL', reason: 'Client budget was cut', improvement: 'Follow up next quarter when budget is restored' },
      { customerId: c2.id, quotationNo: 'QT-2026-007', openDate: new Date('2026-12-10'), projectStartDate: new Date('2026-12-10'), projectClosedDate: new Date('2027-08-01'), projectDuration: 8, lastMutationDate: new Date('2026-12-10'), probability: 10, estimatedRevenue: 15000, quotationSent: false, tender: false, agent: null, partner: null, description: 'Initial consulting retainer', attachmentPath: null, status: 'OPEN', reason: '', improvement: '' },
      { customerId: c3.id, quotationNo: 'QT-2026-008', openDate: today, projectStartDate: today, projectClosedDate: null, projectDuration: 12, lastMutationDate: today, probability: 10, estimatedRevenue: 200000, quotationSent: false, tender: true, agent: 'Agent D', partner: 'Partner Z', description: 'Large scale infrastructure project', attachmentPath: null, status: 'OPEN', reason: '', improvement: '' },
      { customerId: c5.id, quotationNo: 'QT-2026-009', openDate: today, projectStartDate: today, projectClosedDate: null, projectDuration: 6, lastMutationDate: today, probability: 5, estimatedRevenue: 62000, quotationSent: true, tender: false, agent: null, partner: null, description: 'Website redesign project - pre-screening', attachmentPath: null, status: 'OPEN', reason: '', improvement: '' },
    ]});

    await prisma.order.createMany({ data: [
      { customerId: c2.id, orderNumber: 'TCH-001', openDate: new Date('2024-02-01'), closedDate: null, probability: 100, totalValue: 35000, description: 'Annual maintenance - ongoing order' },
      { customerId: c3.id, orderNumber: 'GSL-001', openDate: new Date('2024-03-10'), closedDate: new Date('2024-06-20'), probability: 100, totalValue: 120000, description: 'Cloud migration project - completed' },
    ]});

    return NextResponse.json({ success: true, message: 'Sample data loaded!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
