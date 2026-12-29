import { NextRequest, NextResponse } from 'next/server';
import { planTrip } from '@/lib/gtfs-server';
import type { PlanMode } from '@/lib/gtfs-public';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const rawMode = q.get('mode');
  const mode: PlanMode = rawMode === 'arrive' ? 'arrive' : 'depart';
  try {
    return NextResponse.json(
      await planTrip(
        {
          from: q.get('from') || '',
          to: q.get('to') || '',
          date: q.get('date') || '',
          time: q.get('time') || '',
          mode,
        },
        q.get('sample') === '1'
      ),
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Trip could not be planned.' },
      { status: 400 }
    );
  }
}
