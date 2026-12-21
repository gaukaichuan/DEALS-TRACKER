import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const deals = await prisma.deal.findMany({ include: { customer: true } });
    const orders = await prisma.order.findMany();

    const openDeals = deals.filter(d => d.status === 'OPEN');
    const wonDeals = deals.filter(d => d.status === 'WON');
    const lostDeals = deals.filter(d => d.status === 'LOST');
    const cancelDeals = deals.filter(d => d.status === 'CANCEL');

    // 1. KPI Metrics
    const totalPipeline = openDeals.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
    const weightedForecast = openDeals.reduce((s, d) => s + (Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0), 0);
    const terminalDeals = wonDeals.length + lostDeals.length + cancelDeals.length;
    const winRate = terminalDeals ? Math.round((wonDeals.length / terminalDeals) * 100) : 0;
    const avgDealSize = openDeals.length ? Math.round(totalPipeline / openDeals.length) : 0;

    // 2. Pipeline by Stage (Funnel)
    const stages = [1, 5, 10, 25, 50, 75, 90];
    const stageLabels: Record<number, string> = { 1: 'New Lead', 5: 'RFI', 10: 'Survey', 25: 'RFQ/Tender', 50: 'Tech Clarify', 75: 'Techno-com', 90: 'Verbal' };
    const pipelineByStage = stages.map(p => {
      const list = openDeals.filter(d => Number(d.probability) === p);
      return { stage: stageLabels[p], value: list.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0), count: list.length };
    });

    // 3. Forecast by Month (based on projectClosedDate)
    const forecastByMonth: Record<string, number> = {};
    openDeals.forEach(d => {
      if (d.projectClosedDate) {
        const date = new Date(d.projectClosedDate);
        const month = date.toLocaleString('default', { month: 'short', year: '2-digit' });
        const weighted = (Number(d.probability || 0) / 100) * Number(d.estimatedRevenue || 0);
        forecastByMonth[month] = (forecastByMonth[month] || 0) + weighted;
      }
    });
    const monthlyForecast = Object.entries(forecastByMonth).map(([month, value]) => ({ month, value: Math.round(value) }));

    // 4. Deals by Country
    const byCountry: Record<string, number> = {};
    openDeals.forEach(d => {
      const c = d.customer?.country || 'Unassigned';
      byCountry[c] = (byCountry[c] || 0) + Number(d.estimatedRevenue || 0);
    });
    const dealsByCountry = Object.entries(byCountry).map(([country, value]) => ({ country, value: Math.round(value) })).sort((a, b) => b.value - a.value);

    // 5. Deals by Agent
    const byAgent: Record<string, number> = {};
    openDeals.forEach(d => {
      if (d.agent) byAgent[d.agent] = (byAgent[d.agent] || 0) + Number(d.estimatedRevenue || 0);
    });
    const dealsByAgent = Object.entries(byAgent).map(([agent, value]) => ({ agent, value: Math.round(value) })).sort((a, b) => b.value - a.value);

    // 6. Win/Loss Pie Chart Data
    const winLossData = [
      { name: 'Won', value: wonDeals.length, color: '#10b981' },
      { name: 'Lost', value: lostDeals.length, color: '#ef4444' },
      { name: 'Cancelled', value: cancelDeals.length, color: '#64748b' },
      { name: 'Open', value: openDeals.length, color: '#3b82f6' },
    ].filter(d => d.value > 0);

    return NextResponse.json({
      kpis: { totalPipeline, weightedForecast, winRate, avgDealSize, openCount: openDeals.length, wonCount: wonDeals.length },
      pipelineByStage,
      monthlyForecast,
      dealsByCountry,
      dealsByAgent,
      winLossData
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to load analysis' }, { status: 500 });
  }
}
