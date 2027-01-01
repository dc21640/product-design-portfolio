import { NextResponse } from 'next/server';
import { getLiveStatus } from '@/lib/gtfs-rt';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const status = await getLiveStatus();
  return NextResponse.json(status, { headers: { 'Cache-Control': 'no-store' } });
}
