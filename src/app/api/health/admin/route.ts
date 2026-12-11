import {NextRequest,NextResponse} from 'next/server';
import {probeAdminSdk} from '../../../../lib/data/admin';
import {corsHeaders,preflight} from '../../../../lib/server/cors';
export const dynamic='force-dynamic';
export const runtime='nodejs';
/** Readiness probe. Packaged terminals call it cross-origin (see terminal-sync.ts), so it carries the same origin allowlist as /api/data. */
export async function GET(req:NextRequest){
 const headers=corsHeaders(req);if(headers===null)return NextResponse.json({error:'Origin rejected'},{status:403});
 const status=await probeAdminSdk();if(!status.ready)console.error('Database health check failed',status.error);
 return NextResponse.json({ready:status.ready,provider:'postgresql'},{status:status.ready?200:503,headers});
}
export function OPTIONS(req:NextRequest){return preflight(req);}
