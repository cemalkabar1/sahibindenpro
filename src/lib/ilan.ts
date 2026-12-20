// Excel satırını yayın motorunun beklediği ilan verisine çevirir ve eksikleri bulur.
import type { Satir } from './excel'

export type Guvenlik = { saticiAd: string; saticiEposta: string; saticiAdres: string; tedarikciTur: string; tedarikciAd: string; tedarikciEposta: string; tedarikciAdres: string }
export const BOS_GUVENLIK: Guvenlik = { saticiAd: '', saticiEposta: '', saticiAdres: '', tedarikciTur: 'İthalatçı', tedarikciAd: '', tedarikciEposta: '', tedarikciAdres: '' }

export type Veri = {
  baslik: string; aciklama: string; fiyat: number | null
  mevsim: string | null; ebat: string | null; marka: string | null; yil: string | null
  yuk: string | null; hiz: string | null; ikinciEl: boolean
  jantCap: string | null; jantGenislik: string | null; pcd: string | null; et: string | null; renk: string | null
  resimler: string[]
  ozellikler: Record<string, string>
  magazaKategori?: string
  kat: string[]
  guvenlik?: Guvenlik
}
export type Ilan = { u: string; ad: string; kat: string[]; v: Veri }
export type Paket = { k: string; son: number | null; d: string; t: number; i: Ilan[] }
export type Denetim = { satir: number; ilan: Ilan | null; hatalar: string[]; uyarilar: string[] }

const bos = (s?: string) => (s && s.trim() ? s.trim() : null)

/** Basit, kararlı bir özet: aynı ilan yeniden yüklenirse aynı kimliği alır (çift ilan önlemi). */
export function ozet(s: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')
}

export function ozellikCoz(metin: string): Record<string, string> {
  const o: Record<string, string> = {}
  for (const parca of metin.split(/[;\n]/)) {
    const i = parca.indexOf(':')
    if (i <= 0) continue
    const a = parca.slice(0, i).trim(), d = parca.slice(i + 1).trim()
    if (a && d) o[a] = d
  }
  return o
}

const MEVSIM: Record<string, string> = { yaz: 'Yaz', kış: 'Kış', kis: 'Kış', 'dört mevsim': 'Dört Mevsim', 'dort mevsim': 'Dört Mevsim', '4 mevsim': 'Dört Mevsim' }

export function denetle(s: Satir, fotolar: Record<string, string>, guvenlik: Guvenlik | null): Denetim {
  const d = s.deger, hatalar: string[] = [], uyarilar: string[] = []
  const kat = (d['Kategori Yolu'] ?? '').split('>').map(x => x.trim()).filter(Boolean)
  const baslik = (d['İlan Başlığı'] ?? '').trim()
  const aciklama = (d['Açıklama'] ?? '').replace(/\r\n/g, '\n').trim()
  const fiyatHam = (d['Fiyat'] ?? '').replace(/\s|TL|₺/gi, '')
  const fiyat = fiyatHam ? Number(fiyatHam.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) : NaN
  if (!kat.length) hatalar.push('Kategori yolu boş')
  if (!baslik) hatalar.push('Başlık boş')
  else if (baslik.length > 65) uyarilar.push(`Başlık ${baslik.length} karakter, sahibinden kısaltmanızı isteyebilir`)
  if (!aciklama) hatalar.push('Açıklama boş')
  if (!fiyatHam || isNaN(fiyat) || fiyat <= 0) hatalar.push('Fiyat sayı değil')
  const durum = (d['Durumu'] ?? '').toLocaleLowerCase('tr')
  const ikinciEl = /ikinci|2\.? ?el|çıkma|kullanılmış/.test(durum)
  const resimler: string[] = []
  for (const ad of (d['Fotoğraflar'] ?? '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean)) {
    if (/^https?:\/\//i.test(ad)) { resimler.push(ad); continue }
    const url = fotolar[ad.toLocaleLowerCase('tr')]
    if (url) resimler.push(url); else hatalar.push(`Fotoğraf yüklenmemiş: ${ad}`)
  }
  if (!resimler.length && !hatalar.some(h => h.startsWith('Fotoğraf'))) uyarilar.push('Fotoğraf yok')
  const ebatHam = (d['Lastik Ebatı'] ?? '').replace(/\D/g, '')
  const mevsim = bos(d['Mevsim']) ? MEVSIM[d['Mevsim']!.toLocaleLowerCase('tr').trim()] ?? d['Mevsim']!.trim() : null
  if (!ikinciEl && guvenlik && !guvenlik.saticiAd) uyarilar.push('Ürün güvenliği satıcı bilgileri boş (sıfır ilanlarda istenebilir)')
  if (hatalar.length) return { satir: s.no, ilan: null, hatalar, uyarilar }
  const v: Veri = {
    baslik, aciklama, fiyat,
    mevsim, ebat: ebatHam.length >= 6 ? ebatHam : null, marka: bos(d['Marka']), yil: bos(d['Üretim Yılı']),
    yuk: null, hiz: null, ikinciEl,
    jantCap: bos(d['Jant Çapı']), jantGenislik: bos(d['Jant Genişliği']), pcd: bos(d['Bijon Aralığı']), et: bos(d['ET']), renk: bos(d['Renk']),
    resimler, ozellikler: ozellikCoz(d['Özellikler'] ?? ''), kat,
    ...(bos(d['Mağaza Kategorisi']) ? { magazaKategori: d['Mağaza Kategorisi']!.trim() } : {}),
    ...(guvenlik && guvenlik.saticiAd ? { guvenlik } : {}),
  }
  return { satir: s.no, ilan: { u: ozet(kat.join('>') + '|' + baslik + '|' + aciklama), ad: baslik, kat, v }, hatalar, uyarilar }
}
