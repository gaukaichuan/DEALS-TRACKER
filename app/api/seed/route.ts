import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function POST() {
  try {
    console.log('🌱 Starting seed...');
    
    // Create customers
    const c1 = await prisma.customer.create({ 
      data: { 
        companyName: 'Acme Corporation', 
        pic: 'John Doe', 
        businessPhone: '+60123456789', 
        email: 'john@acme.com', 
        address: 'KL, Malaysia' 
      } 
    });
    console.log('✅ Customer 1 created:', c1.id);

    const c2 = await prisma.customer.create({ 
      data: { 
        companyName: 'TechStart Inc.', 
        pic: 'Jane Smith', 
        businessPhone: '+60198765432', 
        email: 'jane@techstart.com', 
        address: 'Penang, Malaysia' 
      } 
    });
    console.log('✅ Customer 2 created:', c2.id);

    const c3 = await prisma.customer.create({ 
      data: { 
        companyName: 'Global Solutions Ltd', 
        pic: 'Ali Baba', 
        businessPhone: '+601122334455', 
        email: 'ali@global.com', 
        address: 'Johor, Malaysia' 
      } 
    });
    console.log('✅ Customer 3 created:', c3.id);

    const c4 = await prisma.customer.create({ 
      data: { 
        companyName: 'Innovate Systems', 
        pic: 'Sarah Lee', 
        businessPhone: '+60166778899', 
        email: 'sarah@innovate.com', 
        address: 'Selangor, Malaysia' 
      } 
    });
    console.log('✅ Customer 4 created:', c4.id);

    // Create employees
    await prisma.employee.createMany({ 
      data: [
        { name: 'Jackson Kai', department: 'Sales Management', email: 'jackson@crm.com', mobilePhone: '+60100000001', address: 'HQ' },
        { name: 'Sales Team A', department: 'Sales', email: 'teamA@crm.com', mobilePhone: '+60100000002', address: 'HQ' }
      ]
    });
    console.log('✅ Employees created');

    // Create deals
    await prisma.deal.createMany({ 
      data: [
        { customerId: c1.id, openDate: new Date(), projectStartDate: new Date(), probability: 90, estimatedRevenue: 50000, quotationSent: true, rating: 'HOT', description: 'Enterprise license upgrade', poNumber: 'PO-2024-001' },
        { customerId: c2.id, openDate: new Date(), projectStartDate: new Date(), probability: 85, estimatedRevenue: 35000, quotationSent: true, rating: 'HOT', description: 'Annual maintenance contract', poNumber: 'PO-2024-002' },
        { customerId: c3.id, openDate: new Date(), projectStartDate: new Date(), probability: 40, estimatedRevenue: 120000, quotationSent: false, rating: 'WARM', description: 'Cloud migration project' },
        { customerId: c4.id, openDate: new Date(), projectStartDate: new Date(), probability: 20, estimatedRevenue: 15000, quotationSent: false, rating: 'COLD', description: 'Initial consulting retainer' },
        { customerId: c1.id, openDate: new Date(), projectStartDate: new Date(), probability: 70, estimatedRevenue: 25000, quotationSent: true, rating: 'WARM', description: 'Add-on modules' }
      ]
    });
    console.log('✅ Deals created');

    return NextResponse.json({ success: true, message: 'Sample data loaded!' });
  } catch (error: any) {
    console.error('❌ Seed error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
