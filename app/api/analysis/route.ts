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
      const unweighted = list.reduce((s, d) => s + Number(d.estimatedRevenue || 0), 0);
      const weighted = list.reduce((s, d) => s + (p / 100) * Number(d.estimatedRevenue || 0), 0);
      return { stage: stageLabels[p], unweighted: Math.round(unweighted), weighted: Math.round(weighted), count: list.length };
    });

    // ✅ 3. Monthly Revenue Recognition (Spread value over project duration)
    const forecastByMonth: Record<string, { unweighted: number; weighted: number }> = {};
    
    openDeals.forEach(d => {
      const duration = Number(d.projectDuration) || 1; // Default to 1 month if missing
      const startDate = new Date(d.projectStartDate);
      
      // Calculate monthly split
      const monthlyUnweighted = Number(d.estimatedRevenue || 0) / duration;
      const monthlyWeighted = monthlyUnweighted * (Number(d.probability || 0) / 100);

      // Loop through each month of the project duration
      for (let i = 0; i < duration; i++) {
        const currentDate = new Date(startDate);
        currentDate.setMonth(startDate.getMonth() + i);
        
        // Format as "Jan-26", "Feb-26", etc.
        const monthKey = currentDate.toLocaleString('default', { month: 'short', year: '2-digit' });

        if (!forecastByMonth[monthKey]) forecastByMonth[monthKey] = { unweighted: 0, weighted: 0 };
        forecastByMonth[monthKey].unweighted += monthlyUnweighted;
        forecastByMonth[monthKey].weighted += monthlyWeighted;
      }
    });

    // Sort months chronologically
    const monthlyForecast = Object.entries(forecastByMonth)
      .map(([month, vals]) => ({ month, unweighted: Math.round(vals.unweighted), weighted: Math.round(vals.weighted) }))
      .sort((a, b) => {
        const dateA = new Date(a.month);
        const dateB = new Date(b.month);
        return dateA.getTime() - dateB.getTime();
      });

    // 4. Deals by Agent (Unweighted)
    const byAgent: Record<string, number> = {};
    openDeals.forEach(d => {
      if (d.agent) byAgent[d.agent] = (byAgent[d.agent] || 0) + Number(d.estimatedRevenue || 0);
    });
    const dealsByAgent = Object.entries(byAgent).map(([agent, value]) => ({ agent, value: Math.round(value) })).sort((a, b) => b.value - a.value);

    // 5. Win/Loss Pie Chart Data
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
      dealsByAgent,
      winLossData
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to load analysis' }, { status: 500 });
  }
}
