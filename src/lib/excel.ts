// Excel şablonu ve okuma. Tarayıcıda çalışır (exceljs dinamik yüklenir).
import type ExcelJS from 'exceljs'

export type Sutun = { ad: string; zorunlu?: boolean; genislik: number; not: string }

export const SUTUNLAR: Sutun[] = [
  { ad: 'Kategori Yolu', zorunlu: true, genislik: 44, not: 'sahibinden\'deki kategori adımları, aralarına > koyarak. Örnek: Otomotiv Ekipmanları > Jant & Lastik > Aksesuar & Ekipman' },
  { ad: 'İlan Başlığı', zorunlu: true, genislik: 50, not: 'İlanın başlığı.' },
  { ad: 'Açıklama', zorunlu: true, genislik: 60, not: 'İlan açıklaması. Hücre içinde Alt+Enter ile satır atlayabilirsiniz.' },
  { ad: 'Fiyat', zorunlu: true, genislik: 12, not: 'TL, sadece sayı. Örnek: 999' },
  { ad: 'Durumu', genislik: 12, not: 'Sıfır ya da İkinci El. Boşsa Sıfır.' },
  { ad: 'Fotoğraflar', genislik: 40, not: 'Yüklediğiniz fotoğrafların dosya adları ya da fotoğraf linkleri, virgülle ayrılmış. Örnek: on.jpg, arka.jpg' },
  { ad: 'Mağaza Kategorisi', genislik: 20, not: 'Mağazanızın kendi kategori adı (varsa). Örnek: SIFIR JANTLAR' },
  { ad: 'Özellikler', genislik: 50, not: 'Formdaki diğer alanlar, "Alan adı: Değer" şeklinde ve noktalı virgülle ayrılmış. Örnek: Ürün: Basınç Sensörü; Takaslı: Hayır' },
  { ad: 'Marka', genislik: 14, not: 'İsteğe bağlı (jant, lastik ve markalı ürünler).' },
  { ad: 'Lastik Ebatı', genislik: 14, not: 'Lastik ilanlarında. Örnek: 205/55R16' },
  { ad: 'Mevsim', genislik: 12, not: 'Lastik ilanlarında: Yaz, Kış ya da Dört Mevsim.' },
  { ad: 'Üretim Yılı', genislik: 12, not: 'Lastik ilanlarında. Örnek: 2024' },
  { ad: 'Jant Çapı', genislik: 10, not: 'Jant ilanlarında, inç. Örnek: 18' },
  { ad: 'Jant Genişliği', genislik: 12, not: 'Jant ilanlarında. Örnek: 8' },
  { ad: 'Bijon Aralığı', genislik: 12, not: 'Jant ilanlarında. Örnek: 5x112' },
  { ad: 'ET', genislik: 8, not: 'Jant ilanlarında ofset. Örnek: 35' },
  { ad: 'Renk', genislik: 10, not: 'Jant ilanlarında. Örnek: Siyah' },
]

export const ORNEKLER: (string | number)[][] = [
  ['Otomotiv Ekipmanları > Jant & Lastik > Aksesuar & Ekipman', 'Ford Focus Kuga TPMS Lastik Basınç Sensörü', 'Ford Focus ve Kuga için programlanabilir lastik basınç sensörü.\nFiyat tek adet içindir.', 999, 'Sıfır', 'sensor1.jpg, sensor2.jpg', '', 'Ürün: Basınç Sensörü; Takaslı: Hayır', '', '', '', '', '', '', '', '', ''],
  ['Otomotiv Ekipmanları > Jant & Lastik > Jant', '18 inç 5x112 Siyah Jant Takımı', '4 adet, hasarsız.', 24000, 'İkinci El', 'jant1.jpg', '2.EL JANTLAR', '', '', '', '', '', 18, 8, '5x112', 35, 'Siyah'],
]

const yuklExcel = async () => (await import('exceljs')).default

/** Boş şablonu (iki örnek satırla) indirir. */
export async function sablonIndir() {
  const Excel = await yuklExcel()
  const wb = new Excel.Workbook()
  const ws = wb.addWorksheet('İlanlar', { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = SUTUNLAR.map(s => ({ header: s.ad + (s.zorunlu ? ' *' : ''), key: s.ad, width: s.genislik }))
  ws.getRow(1).font = { bold: true }
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE68A' } }
  SUTUNLAR.forEach((s, i) => { ws.getCell(1, i + 1).note = s.not })
  ORNEKLER.forEach(r => ws.addRow(r))
  ws.getColumn(3).alignment = { wrapText: true, vertical: 'top' }
  const yardim = wb.addWorksheet('Nasıl Doldurulur')
  yardim.columns = [{ header: 'Sütun', width: 22 }, { header: 'Açıklama', width: 110 }]
  yardim.getRow(1).font = { bold: true }
  SUTUNLAR.forEach(s => yardim.addRow([s.ad + (s.zorunlu ? ' (zorunlu)' : ''), s.not]))
  yardim.addRow([])
  yardim.addRow(['Not', 'Örnek satırları silip kendi ilanlarınızı yazın. Her satır bir ilandır. Formda boş kalan zorunlu alanlara standart değer seçilir, ilan atlanmaz.'])
  const buf = await wb.xlsx.writeBuffer()
  indir(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'sahibindenPro-sablon.xlsx')
}

/** Verilen satırları şablon sütunlarıyla (varsa ek sütunlar sonda) Excel'e yazar. */
export async function excelYaz(satirlar: Record<string, string>[], dosyaAdi: string) {
  const Excel = await yuklExcel()
  const wb = new Excel.Workbook()
  const ws = wb.addWorksheet('İlanlar', { views: [{ state: 'frozen', ySplit: 1 }] })
  const ekler = Object.keys(satirlar[0] ?? {}).filter(a => !SUTUNLAR.some(s => s.ad === a))
  ws.columns = [...SUTUNLAR.map(s => ({ header: s.ad + (s.zorunlu ? ' *' : ''), key: s.ad, width: s.genislik })), ...ekler.map(a => ({ header: a, key: a, width: a === 'İlan Linki' ? 50 : 16 }))]
  ws.getRow(1).font = { bold: true }
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE68A' } }
  for (const s of satirlar) ws.addRow({ ...s, Fiyat: /^\d+$/.test(s['Fiyat'] ?? '') ? Number(s['Fiyat']) : s['Fiyat'] })
  ws.getColumn(3).alignment = { wrapText: true, vertical: 'top' }
  const buf = await wb.xlsx.writeBuffer()
  indir(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), dosyaAdi)
}

export function indir(b: Blob, ad: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ad; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export type Satir = { no: number; deger: Record<string, string> }

const hucre = (c: ExcelJS.Cell): string => {
  const v = c.value as unknown
  if (v == null) return ''
  if (typeof v === 'object') {
    const o = v as { richText?: { text: string }[]; text?: string; result?: unknown; hyperlink?: string }
    if (o.richText) return o.richText.map(r => r.text).join('')
    if (o.text) return String(o.text)
    if (o.result != null) return String(o.result)
    if (o.hyperlink) return o.hyperlink
    if (v instanceof Date) return v.toISOString().slice(0, 10)
  }
  return String(v)
}

const sade = (s: string) => s.toLocaleLowerCase('tr').replace(/\*/g, '').replace(/\s+/g, ' ').trim()

/** İlk sayfadaki satırları sütun adına göre okur (sütun sırası değişse de çalışır). */
export async function excelOku(dosya: File): Promise<Satir[]> {
  const Excel = await yuklExcel()
  const wb = new Excel.Workbook()
  await wb.xlsx.load(await dosya.arrayBuffer())
  const ws = wb.worksheets[0]
  if (!ws) return []
  const baslik: Record<number, string> = {}
  ws.getRow(1).eachCell((c, i) => {
    const a = sade(hucre(c))
    const s = SUTUNLAR.find(x => sade(x.ad) === a)
    if (s) baslik[i] = s.ad
  })
  const satirlar: Satir[] = []
  ws.eachRow((row, no) => {
    if (no === 1) return
    const deger: Record<string, string> = {}
    row.eachCell({ includeEmpty: false }, (c, i) => { const ad = baslik[i]; if (ad) deger[ad] = hucre(c).trim() })
    if (Object.values(deger).some(Boolean)) satirlar.push({ no, deger })
  })
  return satirlar
}
