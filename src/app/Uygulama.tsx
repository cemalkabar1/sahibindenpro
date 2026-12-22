'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { uploadPresigned } from '@vercel/blob/client'
import { excelOku, sablonIndir, type Satir } from '@/lib/excel'
import { BOS_GUVENLIK, denetle, ozet, type Guvenlik, type Paket } from '@/lib/ilan'
import { PANO_ONEK, SAHIBINDEN_ADRES } from '@/lib/toplu'
import { yerImi, YER_IMI_ADI } from '@/lib/yer-imi'
import { cikisYap } from './actions'
import MagazaCek from './MagazaCek'

const FOTO_DEPO = 'sbpFotolar'
const GUVENLIK_DEPO = 'sbpGuvenlik'
const PARTI_DEPO = 'sbpParti'

type Sonuc = { k: string; t: [string, string | null][]; h: [string, string][] }

const oku = <T,>(k: string, yedek: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : yedek } catch { return yedek } }
const yaz = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* depo kapalı */ } }

export default function Uygulama() {
  const [fotolar, setFotolar] = useState<Record<string, string>>({})
  const [yukleniyor, setYukleniyor] = useState<{ bitti: number; toplam: number; hata: string[] } | null>(null)
  const [guvenlik, setGuvenlik] = useState<Guvenlik>(BOS_GUVENLIK)
  const [satirlar, setSatirlar] = useState<Satir[]>([])
  const [dosyaAdi, setDosyaAdi] = useState('')
  const [excelHata, setExcelHata] = useState('')
  const [mesaj, setMesaj] = useState('')
  const [sonuc, setSonuc] = useState<{ s: Sonuc; adlar: Record<string, string> } | null>(null)
  const [ustunde, setUstunde] = useState(false)
  const bag = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    setFotolar(oku(FOTO_DEPO, {}))
    setGuvenlik({ ...BOS_GUVENLIK, ...oku(GUVENLIK_DEPO, {}) })
    bag.current?.setAttribute('href', yerImi())
    const h = location.hash, i = h.indexOf('sonuc=')
    if (i >= 0) {
      try {
        const s = JSON.parse(decodeURIComponent(h.slice(i + 6))) as Sonuc
        const parti = oku<{ k: string; adlar: Record<string, string> } | null>(PARTI_DEPO, null)
        if (s && Array.isArray(s.t)) setSonuc({ s, adlar: parti?.k === s.k ? parti.adlar : {} })
      } catch { /* bozuk sonuç */ }
      history.replaceState(null, '', location.pathname)
    }
  }, [])

  const denetimler = useMemo(() => satirlar.map(s => denetle(s, fotolar, guvenlik)), [satirlar, fotolar, guvenlik])
  const hazir = denetimler.filter(d => d.ilan)
  const hatali = denetimler.filter(d => !d.ilan)

  const fotoYukle = async (liste: FileList | File[]) => {
    const dosyalar = [...liste].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|gif|webp|heic)$/i.test(f.name))
    if (!dosyalar.length) return
    const durum = { bitti: 0, toplam: dosyalar.length, hata: [] as string[] }
    setYukleniyor({ ...durum })
    const yeni: Record<string, string> = {}
    let sira = 0
    const isci = async () => {
      while (sira < dosyalar.length) {
        const f = dosyalar[sira++]
        try {
          if (f.size > 15 * 1024 * 1024) throw new Error('15 MB sınırını aşıyor')
          const b = await uploadPresigned(`fotolar/${f.name}`, f, { access: 'public', handleUploadUrl: '/api/yukle' })
          yeni[f.name.toLocaleLowerCase('tr')] = b.url
        } catch (e) { durum.hata.push(`${f.name}: ${(e as Error).message || 'yüklenemedi'}`) }
        durum.bitti++
        setYukleniyor({ ...durum, hata: [...durum.hata] })
      }
    }
    await Promise.all([isci(), isci(), isci()])
    setFotolar(eski => { const t = { ...eski, ...yeni }; yaz(FOTO_DEPO, t); return t })
  }

  const excelSec = async (f: File | undefined) => {
    if (!f) return
    setExcelHata(''); setMesaj('')
    try {
      const s = await excelOku(f)
      if (!s.length) setExcelHata('Dosyada ilan satırı bulunamadı. İlk sayfanın ilk satırında sütun başlıkları olmalı (şablondaki gibi).')
      setSatirlar(s); setDosyaAdi(f.name)
    } catch (e) { setExcelHata('Excel okunamadı: ' + ((e as Error).message || 'dosya bozuk ya da .xlsx değil')) }
  }

  const guvenlikDegis = (k: keyof Guvenlik, v: string) => setGuvenlik(g => { const t = { ...g, [k]: v }; yaz(GUVENLIK_DEPO, t); return t })

  const yayinla = async () => {
    const ilanlar = hazir.map(d => d.ilan!)
    if (!ilanlar.length) return
    const k = ozet(ilanlar.map(x => x.u).join(',') + Date.now())
    const paket: Paket = { k, son: null, d: location.origin + '/', t: Date.now(), i: ilanlar }
    yaz(PARTI_DEPO, { k, adlar: Object.fromEntries(ilanlar.map(x => [x.u, x.ad])) })
    try {
      await navigator.clipboard.writeText(PANO_ONEK + JSON.stringify(paket))
      setMesaj(`${ilanlar.length} ilan kopyalandı. Açılan sahibinden sekmesinde yer imleri çubuğundaki ${YER_IMI_ADI} düğmesine basın.`)
      window.open(SAHIBINDEN_ADRES, '_blank')
    } catch { setMesaj('Liste panoya kopyalanamadı. Tarayıcının pano iznini açıp yeniden deneyin.') }
  }

  const fotoAdlari = Object.keys(fotolar)

  return (
    <main>
      <header className="ust">
        <div>
          <div className="logo">+sahibinden<b>Pro</b></div>
          <div className="alt">Excel&apos;deki ilanları sahibinden&apos;e sırayla verir.</div>
        </div>
        <div className="satirlar">
        <form action={cikisYap}><button type="submit" className="ikincil">Çıkış</button></form>
        <a ref={bag} className="yerimi" title="Bu düğmeyi tutup tarayıcının yer imleri çubuğuna sürükleyin" onClick={e => { e.preventDefault(); setMesaj('Bu düğmeye burada basılmaz. Tutup yer imleri çubuğuna sürükleyin, sonra sahibinden sekmesinde basın.') }}>{YER_IMI_ADI}</a>
        </div>
      </header>

      {sonuc && (
        <section className="kart genis" style={{ marginBottom: 14 }}>
          <h2>Son yayının sonucu</h2>
          <div className="ozet"><div><b>{sonuc.s.t.length}</b>yayında</div><div><b>{sonuc.s.h.length}</b>atlandı</div></div>
          <div className="tablo">
            <table><thead><tr><th>İlan</th><th>Durum</th></tr></thead><tbody>
              {sonuc.s.t.map(([u, a]) => <tr key={u}><td>{sonuc.adlar[u] ?? u}</td><td><span className="rozet r-iyi">Yayında</span> {a && <a href={a} target="_blank" rel="noreferrer">ilanı aç</a>}</td></tr>)}
              {sonuc.s.h.map(([u, m]) => <tr key={u}><td>{sonuc.adlar[u] ?? u}</td><td><span className="rozet r-hata">Atlandı</span> {m}</td></tr>)}
            </tbody></table>
          </div>
        </section>
      )}

      <MagazaCek onEkle={(s, ad) => { setSatirlar(s); setDosyaAdi(ad); setExcelHata(''); setMesaj('') }} />

      <div className="izgara">
        <section className="kart">
          <h2><span className="no">1</span>Şablonu indirin</h2>
          <p>Her satır bir ilan. Kategori yolunu sahibinden&apos;deki adımlarla yazın, formdaki diğer alanları Özellikler sütununa &quot;Alan: Değer&quot; şeklinde ekleyin.</p>
          <button onClick={() => sablonIndir()}>Excel şablonunu indir</button>
        </section>

        <section className="kart">
          <h2><span className="no">2</span>Fotoğrafları yükleyin</h2>
          <p>Excel&apos;in Fotoğraflar sütununa buradaki dosya adlarını yazın. Link yazarsanız yükleme gerekmez. Fotoğraf başına en çok 15 MB.</p>
          <label className={'birak' + (ustunde ? ' ustunde' : '')} onDragOver={e => { e.preventDefault(); setUstunde(true) }} onDragLeave={() => setUstunde(false)} onDrop={e => { e.preventDefault(); setUstunde(false); fotoYukle(e.dataTransfer.files) }}>
            Fotoğrafları buraya bırakın ya da seçmek için tıklayın
            <input type="file" accept="image/*" multiple hidden onChange={e => e.target.files && fotoYukle(e.target.files)} />
          </label>
          {yukleniyor && <div className="not" style={{ marginTop: 6 }}>{yukleniyor.bitti < yukleniyor.toplam ? `Yükleniyor ${yukleniyor.bitti}/${yukleniyor.toplam}` : `${yukleniyor.toplam - yukleniyor.hata.length} fotoğraf yüklendi`}{yukleniyor.hata.length > 0 && <div style={{ color: 'var(--kirmizi)' }}>{yukleniyor.hata.slice(0, 5).join(' · ')}</div>}</div>}
          {fotoAdlari.length > 0 && (
            <>
              <div className="fotolar">{fotoAdlari.slice(-40).map(a => <figure key={a}><img src={fotolar[a]} alt="" />{a}</figure>)}</div>
              <div className="satirlar" style={{ marginTop: 6 }}><span className="not">{fotoAdlari.length} fotoğraf kayıtlı</span><button className="ikincil" onClick={() => { setFotolar({}); yaz(FOTO_DEPO, {}) }}>Listeyi temizle</button></div>
            </>
          )}
        </section>

        <section className="kart">
          <h2><span className="no">3</span>Excel&apos;i yükleyin</h2>
          <p>Doldurduğunuz .xlsx dosyasını seçin. Satırlar aşağıda kontrol edilir.</p>
          <label className="dugme sari" style={{ cursor: 'pointer' }}>Excel dosyası seç<input type="file" accept=".xlsx" hidden onChange={e => { excelSec(e.target.files?.[0]); e.target.value = '' }} /></label>
          {dosyaAdi && <span className="not" style={{ marginLeft: 8 }}>{dosyaAdi}</span>}
          {excelHata && <div className="uyari-kutu" style={{ marginTop: 8 }}>{excelHata}</div>}
        </section>

        <section className="kart">
          <h2><span className="no">4</span>Ürün güvenliği bilgileri</h2>
          <p>sahibinden sıfır ürün ilanlarında ister. Bir kez girin, bu tarayıcıda saklanır.</p>
          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{guvenlik.saticiAd ? 'Kayıtlı: ' + guvenlik.saticiAd : 'Bilgileri gir'}</summary>
            <div style={{ marginTop: 10 }}>
              <label className="alan"><span>Satıcı ünvanı</span><input type="text" value={guvenlik.saticiAd} onChange={e => guvenlikDegis('saticiAd', e.target.value)} /></label>
              <label className="alan"><span>Satıcı e-posta</span><input type="email" value={guvenlik.saticiEposta} onChange={e => guvenlikDegis('saticiEposta', e.target.value)} /></label>
              <label className="alan"><span>Satıcı açık adres</span><textarea rows={2} value={guvenlik.saticiAdres} onChange={e => guvenlikDegis('saticiAdres', e.target.value)} /></label>
              <label className="alan"><span>Tedarikçi türü</span><select value={guvenlik.tedarikciTur} onChange={e => guvenlikDegis('tedarikciTur', e.target.value)}>{['İmalatçı', 'İthalatçı', 'Yetkili temsilci', 'İfa hizmet sağlayıcı'].map(t => <option key={t}>{t}</option>)}</select></label>
              <label className="alan"><span>Tedarikçi ünvanı</span><input type="text" value={guvenlik.tedarikciAd} onChange={e => guvenlikDegis('tedarikciAd', e.target.value)} /></label>
              <label className="alan"><span>Tedarikçi e-posta</span><input type="email" value={guvenlik.tedarikciEposta} onChange={e => guvenlikDegis('tedarikciEposta', e.target.value)} /></label>
              <label className="alan"><span>Tedarikçi açık adres</span><textarea rows={2} value={guvenlik.tedarikciAdres} onChange={e => guvenlikDegis('tedarikciAdres', e.target.value)} /></label>
            </div>
          </details>
        </section>

        {satirlar.length > 0 && (
          <section className="kart genis">
            <h2><span className="no">5</span>Kontrol ve yayın</h2>
            <div className="ozet"><div><b>{satirlar.length}</b>satır</div><div><b style={{ color: 'var(--yesil)' }}>{hazir.length}</b>hazır</div><div><b style={{ color: 'var(--kirmizi)' }}>{hatali.length}</b>hatalı (gönderilmez)</div></div>
            <div className="tablo">
              <table><thead><tr><th>Satır</th><th>Başlık</th><th>Kategori</th><th>Fiyat</th><th>Foto</th><th>Durum</th></tr></thead><tbody>
                {denetimler.map((d, i) => {
                  const s = satirlar[i].deger
                  return (
                    <tr key={d.satir}>
                      <td>{d.satir}</td>
                      <td>{s['İlan Başlığı']}</td>
                      <td className="not">{(s['Kategori Yolu'] ?? '').split('>').map(x => x.trim()).filter(Boolean).slice(-1)[0]}</td>
                      <td>{s['Fiyat']}</td>
                      <td>{d.ilan ? d.ilan.v.resimler.length : '-'}</td>
                      <td>
                        {d.hatalar.length ? <span className="rozet r-hata">{d.hatalar.join(', ')}</span> : d.uyarilar.length ? <span className="rozet r-uyari">{d.uyarilar.join(', ')}</span> : <span className="rozet r-iyi">Hazır</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody></table>
            </div>
            <div className="satirlar" style={{ marginTop: 12 }}>
              <button className="sari" disabled={!hazir.length} onClick={yayinla}>Listeyi kopyala ve sahibinden&apos;i aç ({hazir.length} ilan)</button>
              <span className="not">sahibinden sekmesi açılınca yer imleri çubuğundaki {YER_IMI_ADI} düğmesine basın. İlanlar sırayla verilir, sekmeyi kapatmayın.</span>
            </div>
            {mesaj && <div className="uyari-kutu" style={{ marginTop: 10 }}>{mesaj}</div>}
          </section>
        )}
      </div>
      {!satirlar.length && mesaj && <div className="uyari-kutu" style={{ marginTop: 14 }}>{mesaj}</div>}

      <section className="kart" style={{ marginTop: 14 }}>
        <h2>Yer imi nasıl kurulur?</h2>
        <p>Sağ üstteki sarı <b>{YER_IMI_ADI}</b> düğmesini fareyle tutup tarayıcının yer imleri çubuğuna sürükleyin. Çubuk görünmüyorsa Ctrl+Shift+B (Mac&apos;te Cmd+Shift+B) ile açın. Kurulum bir kez yapılır, düğme her basışta güncel kodu kendisi alır.</p>
        <p className="not">+sahibindenPro hiçbir ödeme yapmaz, doping almaz. Ödeme isteyen bir adıma gelinirse o ilan atlanır ve sıradakine geçilir.</p>
      </section>
    </main>
  )
}
