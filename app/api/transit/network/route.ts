import {NextResponse} from 'next/server';
import {getNetwork} from '@/lib/gtfs-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:Request){try{return NextResponse.json(await getNetwork(new URL(req.url).searchParams.get('sample')==='1'),{headers:{'Cache-Control':'public, s-maxage=900, stale-while-revalidate=900'}});}catch(err){return NextResponse.json({error:err instanceof Error?err.message:'The schedule feed is unavailable.'},{status:503});}}
