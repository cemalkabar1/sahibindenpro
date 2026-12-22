// Mağazadan çekilen veriyi okur ve Excel satırına çevirir.
import type { Satir } from './excel'
import { CEKIM_ONEK } from './cekim'

export type CekilenIlan = { no: string; b: string; f: number | null; p: string; k: string[]; o: [string, string][]; a: string; r: string[] }
export type Cekim = { m: string; t: number; i: CekilenIlan[]; h: [string, string][] }

const yazi = (x: unknown, n = 300) => (typeof x === 'string' ? x.slice(0, n) : '')
const FOTO = /^https:\/\/i\d*\.shbdn\.com\/photos\/[\w/.-]+$/i

/** Panodan ya da dosyadan gelen metni doğrular; tanınmayan alanlar atılır. */
export function cekimCoz(ham: string): Cekim | null {
  const m = ham.trim()
  if (!m.startsWith(CEKIM_ONEK)) return null
  try {
    const v = JSON.parse(m.slice(CEKIM_ONEK.length))
    if (!v || !Array.isArray(v.i)) return null
    const i = (v.i as Record<string, unknown>[]).filter(x => x && /^\d{8,12}$/.test(String(x.no))).map((x): CekilenIlan => ({
      no: String(x.no), b: yazi(x.b), f: typeof x.f === 'number' && isFinite(x.f) ? x.f : null, p: yazi(x.p, 5),
      k: Array.isArray(x.k) ? x.k.map(y => yazi(y)).filter(Boolean) : [],
      o: Array.isArray(x.o) ? x.o.filter(y => Array.isArray(y)).map(y => [yazi(y[0]), yazi(y[1])] as [string, string]).filter(y => y[0]) : [],
      a: yazi(x.a, 32000), r: Array.isArray(x.r) ? x.r.filter((y): y is string => typeof y === 'string' && FOTO.test(y)) : [],
    }))
    return { m: yazi(v.m, 80), t: Number(v.t) || Date.now(), i, h: Array.isArray(v.h) ? v.h.map((y: unknown[]) => [yazi(y?.[0]), yazi(y?.[1])] as [string, string]) : [] }
  } catch { return null }
}

/** Kullanıcının yazdığı mağaza adını ya da adresini mağaza alt alan adına çevirir. */
export function magazaAdi(girdi: string): string | null {
  let t = girdi.trim().toLocaleLowerCase('tr').replace(/^https?:\/\//, '').split(/[/?#]/)[0]
  if (t.includes('.')) { if (!t.endsWith('.sahibinden.com')) return null; t = t.slice(0, -'.sahibinden.com'.length) }
  t = t.replace(/[ıİ]/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[\s_]+/g, '')
  return /^[a-z0-9][a-z0-9-]*$/.test(t) && !['www', 'banaozel', 'secure', 'otogalerim'].includes(t) ? t : null
}

export const fiyatYaz = (x: CekilenIlan) => x.f == null ? '' : x.f.toLocaleString('tr-TR') + ' ' + (x.p === '₺' ? 'TL' : x.p)

const ATLA = /^(ilan no|ilan tarihi|kategori|tipi|kimden)$/
export function satirYap(x: CekilenIlan, no: number): Satir {
  const kat = x.k[0] === 'Yedek Parça, Aksesuar, Donanım & Tuning' ? x.k.slice(1) : x.k
  const son = kat[kat.length - 1]
  const d: Record<string, string> = {
    'Kategori Yolu': kat.join(' > '), 'İlan Başlığı': x.b, 'Açıklama': x.a,
    // TL dışındaki fiyat birimiyle yazılır; yayın motoru TL girdiği için bu satır kontrolde hatalı görünür, yanlış fiyata çıkmaz.
    'Fiyat': x.f == null ? '' : x.p === 'TL' || x.p === '₺' ? String(x.f) : `${x.f} ${x.p}`,
    'Fotoğraflar': x.r.join(', '),
  }
  const kalan: string[] = []
  for (const [ad, deger] of x.o) {
    const a = ad.toLocaleLowerCase('tr')
    if (ATLA.test(a) || !deger) continue
    let s = ''
    if (a === 'durumu') s = 'Durumu'
    else if (a === 'marka') s = 'Marka'
    else if (son === 'Lastik') s = /ebat/.test(a) ? 'Lastik Ebatı' : /^(kullanım|mevsim)/.test(a) ? 'Mevsim' : /üretim yılı/.test(a) ? 'Üretim Yılı' : ''
    else if (son === 'Jant') s = /çap|ebat/.test(a) ? 'Jant Çapı' : /geniş/.test(a) ? 'Jant Genişliği' : /bijon ara|pcd/.test(a) ? 'Bijon Aralığı' : /ofset|offset|\bet\b/.test(a) ? 'ET' : /renk/.test(a) ? 'Renk' : ''
    if (s && !d[s]) d[s] = deger
    else kalan.push(`${ad}: ${deger.replace(/;/g, ',')}`)
  }
  d['Özellikler'] = kalan.join('; ')
  return { no, deger: d }
}

/** Şablonla aynı sütunlar (yeniden yüklenebilir) ve yanında ilan no, tarih, link. */
export const ekSutunlar = (x: CekilenIlan): Record<string, string> => ({
  'İlan No': x.no, 'İlan Tarihi': x.o.find(o => o[0].toLocaleLowerCase('tr') === 'ilan tarihi')?.[1] ?? '', 'İlan Linki': `https://www.sahibinden.com/ilan/${x.no}/detay`,
})
