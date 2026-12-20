// Site giriş şifresi. Şifrenin kendisi saklanmaz: tuzlu scrypt özeti fotoğraf deposunda, rastgele adlı bir dosyada durur.
// Oturum çerezi, bu özetle imzalanmış bir değerdir; şifre değişince eski oturumlar kendiliğinden geçersiz olur.
import 'server-only'
import { list, put, del } from '@vercel/blob'
import { randomBytes, scryptSync, createHmac, timingSafeEqual } from 'node:crypto'

const YOL = 'ayar/giris-'
export const CEREZ = 'sbp_oturum'
type Kayit = { tuz: string; ozet: string }

let onbellek: { k: Kayit | null; t: number } | null = null

export async function kayitOku(): Promise<Kayit | null> {
  if (onbellek && Date.now() - onbellek.t < 60_000) return onbellek.k
  const { blobs } = await list({ prefix: YOL, limit: 10 })
  const son = blobs.sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))[0]
  let k: Kayit | null = null
  if (son) { const r = await fetch(son.url, { cache: 'no-store' }); if (r.ok) k = await r.json() as Kayit }
  onbellek = { k, t: Date.now() }
  return k
}

const ozetle = (sifre: string, tuz: string) => scryptSync(sifre, tuz, 64).toString('hex')

export async function sifreKoy(sifre: string): Promise<void> {
  const tuz = randomBytes(16).toString('hex')
  const { blobs } = await list({ prefix: YOL, limit: 10 })
  await put(YOL + 'kayit.json', JSON.stringify({ tuz, ozet: ozetle(sifre, tuz) }), { access: 'public', addRandomSuffix: true, contentType: 'application/json' })
  if (blobs.length) await del(blobs.map(b => b.url))
  onbellek = null
}

export function sifreDogru(k: Kayit, sifre: string): boolean {
  const a = Buffer.from(ozetle(sifre, k.tuz), 'hex'), b = Buffer.from(k.ozet, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

export const oturumDegeri = (k: Kayit) => createHmac('sha256', k.ozet).update('sbp-oturum-1').digest('hex')

export async function oturumGecerli(cerez: string | undefined): Promise<boolean> {
  if (!cerez) return false
  const k = await kayitOku()
  if (!k) return false
  const a = Buffer.from(cerez), b = Buffer.from(oturumDegeri(k))
  return a.length === b.length && timingSafeEqual(a, b)
}
