import { NextRequest, NextResponse } from 'next/server';
import { getStopDepartures } from '@/lib/gtfs-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  try {
    return NextResponse.json(
      await getStopDepartures(
        {
          stopId: q.get('stop') || '',
          date: q.get('date') || '',
          time: q.get('time') || '',
        },
        q.get('sample') === '1'
      ),
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Departures unavailable.' },
      { status: 400 }
    );
  }
}
