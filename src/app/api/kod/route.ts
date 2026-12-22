import { topluGovde } from '@/lib/toplu'
import { CEKIM_MI, cekimGovde } from '@/lib/cekim'
import { ISARET, SITE } from '@/lib/yer-imi'

export const dynamic = 'force-dynamic'

const izinli = (origin: string | null) => !!origin && /^https:\/\/([a-z0-9-]+\.)*sahibinden\.com$/i.test(origin)

/** Yer iminin güncel kodu. Kodda gizli bilgi yoktur; ilan verisi kullanıcının panosundan gelir. */
export function GET(req: Request) {
  const origin = req.headers.get('origin')
  const h: Record<string, string> = { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' }
  if (izinli(origin)) h['Access-Control-Allow-Origin'] = origin!
  return new Response(`window.${ISARET}=1;if(${CEKIM_MI}){${cekimGovde(SITE)}}else{${topluGovde()}};void 0`, { headers: h })
}

export function OPTIONS(req: Request) {
  const origin = req.headers.get('origin')
  return new Response(null, { status: 204, headers: izinli(origin) ? { 'Access-Control-Allow-Origin': origin!, 'Access-Control-Allow-Methods': 'GET', Vary: 'Origin' } : { Vary: 'Origin' } })
}
