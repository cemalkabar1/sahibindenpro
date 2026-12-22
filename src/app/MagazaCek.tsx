'use client'
import { useEffect, useMemo, useState } from 'react'
import { excelYaz, type Satir } from '@/lib/excel'
import { cekimCoz, ekSutunlar, fiyatYaz, magazaAdi, satirYap, type Cekim } from '@/lib/cekim-oku'
import { YER_IMI_ADI } from '@/lib/yer-imi'
import { CEKIM_ISARET } from '@/lib/cekim'

const DEPO = 'sbpCekim'

export default function MagazaCek({ onEkle }: { onEkle: (s: Satir[], ad: string) => void }) {
  const [ad, setAd] = useState('')
  const [cekim, setCekim] = useState<Cekim | null>(null)
  const [mesaj, setMesaj] = useState('')
  const [ara, setAra] = useState('')
  const [secili, setSecili] = useState<Set<string>>(new Set())
  const [izin, setIzin] = useState(false)

  const koy = (c: Cekim) => { setCekim(c); setSecili(new Set(c.i.map(x => x.no))); setIzin(false); setAra('') }
  useEffect(() => { try { const h = localStorage.getItem(DEPO); const c = h ? cekimCoz(h) : null; if (c) koy(c) } catch { /* depo kapalı */ } }, [])

  const ac = () => {
    const m = magazaAdi(ad)
    if (!m) { setMesaj('Mağaza adını adresindeki gibi yazın. Örnek: janthane ya da janthane.sahibinden.com'); return }
    setMesaj(`${m}.sahibinden.com açıldı. O sekmede ${YER_IMI_ADI} yer imine basın.`)
    window.open(`https://${m}.sahibinden.com/${CEKIM_ISARET}`, '_blank')
  }
  const al = (ham: string) => {
    const c = cekimCoz(ham)
    if (!c || !c.i.length) { setMesaj('Çekilmiş ilan bulunamadı. sahibinden sekmesinde çekim bitince "Kopyala ve dön"e basın.'); return }
    koy(c)
    let kayit = true
    try { localStorage.setItem(DEPO, ham.trim()) } catch { kayit = false }
    setMesaj(`${c.i.length} ilan alındı.` + (c.h.length ? ` ${c.h.length} ilan okunamamıştı.` : '') + (kayit ? '' : ' Liste büyük olduğu için bu tarayıcıda saklanamadı; Excel olarak indirin.'))
  }
  const panodan = async () => { try { al(await navigator.clipboard.readText()) } catch { setMesaj('Pano okunamadı. Tarayıcının pano iznini açın ya da indirdiğiniz dosyayı seçin.') } }

  const gorunen = useMemo(() => { const q = ara.toLocaleLowerCase('tr').trim(); return (cekim?.i ?? []).filter(x => !q || (x.b + ' ' + x.k.join(' ') + ' ' + x.no).toLocaleLowerCase('tr').includes(q)) }, [cekim, ara])
  const secilenler = (cekim?.i ?? []).filter(x => secili.has(x.no))
  const hepsi = gorunen.length > 0 && gorunen.every(x => secili.has(x.no))
  const degis = (nolar: string[], ekle: boolean) => setSecili(e => { const t = new Set(e); nolar.forEach(n => ekle ? t.add(n) : t.delete(n)); return t })

  const excel = async () => {
    try { await excelYaz(secilenler.map((x, i) => ({ ...satirYap(x, i + 2).deger, ...ekSutunlar(x) })), `${cekim!.m}-ilanlar.xlsx`) }
    catch (e) { setMesaj('Excel oluşturulamadı: ' + (e as Error).message) }
  }

  return (
    <section className="kart genis" id="magaza" style={{ marginBottom: 14 }}>
      <h2>Mağazadaki ilanları çek</h2>
      <p>Mağaza adını yazın, açılan sayfada {YER_IMI_ADI} yer imine basın. Tüm ilanlar başlık, fiyat, açıklama, özellik ve fotoğraflarıyla okunur. Yalnız bir kategori gerekiyorsa mağaza sayfasında önce o kategoriyi açın.</p>
      <div className="satirlar">
        <input type="text" aria-label="Mağaza adı" placeholder="janthane" value={ad} onChange={e => setAd(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') ac() }} style={{ maxWidth: 260 }} />
        <button className="sari" onClick={ac}>Mağazayı aç</button>
        <button onClick={panodan}>Çekilenleri al</button>
        <label className="dugme ikincil">Dosyadan al<input type="file" accept=".txt" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) al(await f.text()) }} /></label>
      </div>
      {mesaj && <div className="uyari-kutu" role="status" style={{ marginTop: 10 }}>{mesaj}</div>}
      {cekim && (
        <div style={{ marginTop: 14 }}>
          <div className="ozet"><div><b>{cekim.i.length}</b>ilan ({cekim.m})</div><div><b>{cekim.i.reduce((t, x) => t + x.r.length, 0)}</b>fotoğraf</div><div><b>{secilenler.length}</b>seçili</div></div>
          <input type="text" aria-label="Çekilen ilanlarda ara" placeholder="Başlık, kategori ya da ilan no ara" value={ara} onChange={e => setAra(e.target.value)} style={{ maxWidth: 320, marginBottom: 8 }} />
          <div className="tablo">
            <table><thead><tr><th><input type="checkbox" aria-label="Görünenlerin hepsini seç" checked={hepsi} onChange={e => degis(gorunen.map(x => x.no), e.target.checked)} /></th><th>Foto</th><th>Başlık</th><th>Kategori</th><th>Fiyat</th></tr></thead><tbody>
              {gorunen.map(x => (
                <tr key={x.no}>
                  <td><input type="checkbox" aria-label={x.b} checked={secili.has(x.no)} onChange={e => degis([x.no], e.target.checked)} /></td>
                  <td>{x.r[0] ? <img src={x.r[0].replace('/x16_', '/x5_')} alt="" loading="lazy" referrerPolicy="no-referrer" style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6 }} /> : '-'} <span className="not">{x.r.length}</span></td>
                  <td><a href={`https://www.sahibinden.com/ilan/${x.no}/detay`} target="_blank" rel="noreferrer">{x.b}</a></td>
                  <td className="not">{x.k[x.k.length - 1]}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fiyatYaz(x)}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
          <div className="satirlar" style={{ marginTop: 12 }}>
            <button disabled={!secilenler.length} onClick={excel}>Excel indir ({secilenler.length})</button>
            <button className="sari" disabled={!secilenler.length || !izin} onClick={() => { onEkle(secilenler.map((x, i) => satirYap(x, i + 2)), `${cekim.m} mağazasından ${secilenler.length} ilan`); setMesaj('Seçilen ilanlar aşağıdaki Kontrol ve yayın listesine kondu.') }}>Yayın listesine koy</button>
            <button className="ikincil" onClick={() => { setCekim(null); setMesaj(''); try { localStorage.removeItem(DEPO) } catch { /* depo kapalı */ } }}>Listeyi temizle</button>
          </div>
          <label className="not" style={{ display: 'block', marginTop: 8 }}><input type="checkbox" checked={izin} onChange={e => setIzin(e.target.checked)} /> Bu ilanlar bana ait ya da yeniden yayınlamak için sahibinin iznini aldım.</label>
          <p className="not">Fotoğraf dosyaları, sahibinden sekmesindeki &quot;Fotoğrafları indir (ZIP)&quot; düğmesiyle iner. Yayın listesi fotoğrafları sahibinden&apos;deki adresinden alır; eski ilan silinirse o adresler kapanabilir, önce ZIP olarak indirin.</p>
        </div>
      )}
    </section>
  )
}
