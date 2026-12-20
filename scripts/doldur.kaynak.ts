// Yer imi kodunun kaynağı. Değiştirince: node scripts/sahibinden-kod-uret.mjs
type SahibindenVeri = {
  baslik: string; aciklama: string; fiyat: number | null
  mevsim: string | null; ebat: string | null; marka: string | null; yil: string | null
  yuk: string | null; hiz: string | null; ikinciEl: boolean
  jantCap: string | null; jantGenislik: string | null; pcd: string | null; et: string | null; renk: string | null
  resimler: string[]
  gorseller?: string[][]
  magazaGrup?: 'jant' | 'jant_2el' | 'lastik' | 'lastik_2el' | null
  bicim?: { boyut: number; yazi: number; hiza: 'sol' | 'orta' | 'sag'; kalin: boolean; renk: string; baslikVurgu: boolean }
  gorselYeri?: 'ust' | 'alt' | 'yalniz'
  guvenlik?: { saticiAd: string; saticiEposta: string; saticiAdres: string; tedarikciTur: string; tedarikciAd: string; tedarikciEposta: string; tedarikciAdres: string }
  /** Formdaki alan etiketi -> istenen değer (Excel'deki Özellikler sütunu). Her kategoride etiketine göre eşlenir. */
  ozellikler?: Record<string, string>
  /** Mağaza özel kategorisinin adı (varsa). */
  magazaKategori?: string
  /** Kategori yolu; tek ilan doldurmada kategori seçimi için. */
  kat?: string[]
}
/**
 * Formu dolduran işlev. Yer imine ve tarayıcı uzantısına metin olarak gömüldüğü için dışarıdan hiçbir şeye başvurmaz.
 * Yer iminde veri panodan okunur; uzantı veriyi ikinci değişkenle verir ve dönen sonuca göre (eksik alanlar,
 * eklenen fotoğraf sayısı) bir sonraki adıma geçip geçmeyeceğine kendisi karar verir.
 */
async function sahibindenDoldur(onek: string, hazir?: SahibindenVeri, surum?: number): Promise<{ olmadi: string[]; foto: number } | void> {
  const kutu = (metin: string, hata = false) => {
    let d = document.getElementById('sb-not')
    if (!d) { d = document.createElement('div'); d.id = 'sb-not'; d.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:99999;max-width:360px;padding:12px 14px;border-radius:12px;font:14px/1.4 sans-serif;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.3);white-space:pre-line;cursor:pointer'; document.body.appendChild(d); d.onclick = () => d!.remove() }
    d.style.background = hata ? '#b91c1c' : '#15803d'
    d.textContent = metin; void surum
  }
  const bekle = (ms: number) => new Promise(r => setTimeout(r, ms))
  // Toplu yayın takılırsa hangi aşamada kaldığı bilinsin diye son aşama pencereye yazılır.
  const iz = (asama: string) => { try { (window as unknown as { __sbIz?: string }).__sbIz = asama } catch { /* yazılamazsa önemsiz */ } }
  // Süre sınırı: verilen iş bu sürede bitmezse yedek değer döner (asılı kalan indirme ya da çizim bütün ilanı durdurmasın).
  const sureli = <T,>(is: Promise<T>, ms: number, yedek: T): Promise<T> => Promise.race([is, new Promise<T>(r => setTimeout(() => r(yedek), ms))])
  const formVar = () => !!document.getElementById('title')
  // Yer imi kategori seçme sayfasında da çalışır: kategoriyi kendisi seçer, form açılınca doldurmaya geçer.
  const kategoriSayfasi = /\/ilan-ver(\/adim-1)?\/?$/.test(location.pathname)
  if (!/sahibinden\.com$/.test(location.hostname) || (!formVar() && (hazir || !kategoriSayfasi))) { kutu('Bu düğme sahibinden\'de ilan verme sayfasında çalışır. Ürün sayfasında "Kopyala ve Sahibinden\'i Aç"a basıp açılan sayfada yeniden deneyin.', true); return }
  const pencere = window as unknown as { __sbCalisiyor?: boolean }
  if (!hazir && pencere.__sbCalisiyor) { kutu('Doldurma sürüyor, bitmesini bekleyin.'); return }
  let v: SahibindenVeri
  if (hazir) v = hazir
  else {
    let ham = ''
    try { ham = await navigator.clipboard.readText() } catch { /* izin verilmedi */ }
    const onekBul = (s: string) => [onek].find(o => s.startsWith(o))
    if (!onekBul(ham)) ham = window.prompt('Ürün sayfasında "Sahibinden için kopyala"ya basıp buraya yapıştırın:') ?? ''
    const bulunan = onekBul(ham)
    if (!bulunan) { kutu('İlan verisi bulunamadı. Önce ürün sayfasında "Sahibinden için kopyala"ya basın.', true); return }
    try { v = JSON.parse(ham.slice(bulunan.length)) } catch { kutu('İlan verisi okunamadı: panodaki metin bozuk. Ürün sayfasında yeniden kopyalayın.', true); return }
  }
  // Yarım kalmış ilan sorusu açıksa "Hayır, Yeni Bir İlan Vermek İstiyorum" seçilir.
  const yeniIlan = [].slice.call(document.querySelectorAll('button,a')).filter((e: HTMLElement) => !!(e.offsetWidth || e.offsetHeight) && /yeni bir [iİı]lan vermek [iİı]stiyorum/i.test(e.textContent || ''))[0] as HTMLElement | undefined
  if (yeniIlan) { yeniIlan.click(); await bekle(2000) }
  if (!hazir && !formVar()) {
    if (/\/ilan-ver\/?$/.test(location.pathname)) { kutu('Kategori sayfasına geçiliyor. Sayfa açılınca düğmeye yeniden basın.'); location.href = location.origin + '/ilan-ver/adim-1'; return }
    pencere.__sbCalisiyor = true
    try {
      const gorunur = (e: Element | null): e is HTMLElement => !!e && !!((e as HTMLElement).offsetWidth || (e as HTMLElement).offsetHeight)
      const dugme = (d: RegExp) => ([...document.querySelectorAll('button,a')] as HTMLElement[]).find(b => gorunur(b) && d.test((b.textContent ?? '').replace(/\s+/g, ' ').trim())) ?? null
      const liBul = (ad: string) => ([...document.querySelectorAll('li')] as HTMLElement[]).filter(e => { const t = e.querySelector('span[title]') as HTMLElement | null; return gorunur(e) && !!t && t.title === ad }).pop() ?? null
      const jant = v.magazaGrup ? v.magazaGrup.startsWith('jant') : !!v.jantCap || (!v.ebat && !!v.pcd)
      const yol = v.kat && v.kat.length ? v.kat : ['Otomotiv Ekipmanları', 'Jant & Lastik', jant ? 'Jant' : 'Lastik']
      kutu('Kategori seçiliyor: ' + yol.join(' > '))
      for (let n = 0; n < 40 && !document.querySelector('li span[title]') && !dugme(/yeni bir [iİı]lan vermek [iİı]stiyorum/i); n++) await bekle(250)
      // Yarım kalmış bir ilan varsa sahibinden sorar; yeni ilan seçilir.
      const yeni = dugme(/yeni bir [iİı]lan vermek [iİı]stiyorum/i)
      if (yeni) { yeni.click(); await bekle(1500) }
      // Mağaza hesabında liste "Otomotiv Ekipmanları" ile başlar; bireysel hesapta önce üst kategori seçilir.
      let ustSecildi = false
      for (let i = 0; i < yol.length; i++) {
        let li: HTMLElement | null = null
        for (let k = 0; k < 30 && !li; k++) {
          li = liBul(yol[i])
          if (!li && i === 0 && k > 3 && !ustSecildi) { const ust = liBul('Yedek Parça, Aksesuar, Donanım & Tuning'); if (ust) { ustSecildi = true; ust.click(); await bekle(1200) } }
          if (!li) await bekle(250)
        }
        if (!li) { kutu('Kategori bulunamadı: ' + yol[i] + '.\nKategoriyi elle seçin, form açılınca düğmeye yeniden basın.', true); return }
        li.click()
        await bekle(1200)
      }
      let ver: HTMLElement | null = null
      for (let j = 0; j < 20 && !ver; j++) { const b = document.querySelector('.classified-submit-button'); if (gorunur(b)) ver = b; else await bekle(250) }
      if (!ver) { kutu('Kategori seçildi ama "İlan Ver" düğmesi çıkmadı.\nElle devam edin, form açılınca düğmeye yeniden basın.', true); return }
      ver.click()
      for (let n = 0; n < 80 && !formVar(); n++) await bekle(250)
      if (!formVar()) { kutu('Kategori seçildi. Form açılınca düğmeye yeniden basın.'); return }
      await bekle(600)
    } finally { pencere.__sbCalisiyor = false }
  }
  iz('form dolduruluyor')
  kutu('Form dolduruluyor…')

  // Türkçe küçük harfe çevirmede "I" → "ı" olur ("PIRELLI" → "pırellı"); sahibinden listesindeki "Pirelli" ile tutması için ı → i.
  const kucuk = (s: string) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i')
  const norm = (s: string) => kucuk(s).replace(/[^a-z0-9çğiöşü]/g, '')
  const sayi = (s: string) => { const m = s.replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? Number(m[0]) : NaN }
  const yaz = (el: HTMLInputElement, deger: string) => {
    const koy = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    el.focus(); koy.call(el, deger)
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur()
  }
  const secEl = (s: HTMLSelectElement, uyar: (t: string) => boolean): boolean => {
    if (!s || !s.options) return false
    const o = [...s.options].find(x => x.index > 0 && uyar(x.text.trim()))
    if (!o) return false
    if (s.value !== o.value) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })) }
    return true
  }
  const esit = (a: string) => (t: string) => norm(t) === norm(a)
  const sayiEsit = (a: string) => (t: string) => !isNaN(sayi(a)) && sayi(t) === sayi(a) && t.replace(/[^\d]/g, '').length <= a.replace(/[^\d]/g, '').length + 1
  const etiket = (el: HTMLElement) => {
    const l = el.id ? document.querySelector('label[for="' + el.id.replace(/"/g, '') + '"]') : null
    return ((l ?? el.closest('label'))?.textContent ?? '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim()
  }

  // Alan kuralları: etiketi tutan seçim kutusunda, verilen eşleştiricilerden ilk tutan seçenek seçilir.
  const pcdSayi = v.pcd ? (v.pcd.match(/^\s*(\d+)\s*[xX*]\s*([\d.,]+)/) ?? null) : null
  type Kural = { ad: string; etiket: RegExp; uyar: ((t: string) => boolean)[] }
  const kurallar: Kural[] = []
  const kural = (ad: string, etiket: RegExp, ...uyar: (((t: string) => boolean) | null)[]) => { const u = uyar.filter((x): x is (t: string) => boolean => !!x); if (u.length) kurallar.push({ ad, etiket, uyar: u }) }
  // Excel'deki özellikler önce gelir: etiketi tutan alanda istenen değer birebir, yoksa içeren seçenek seçilir.
  const kacis = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const ozellikListe = Object.entries(v.ozellikler ?? {}).filter(([a, d]) => a.trim() && String(d).trim())
  for (const [a, d] of ozellikListe) {
    const de = String(d).trim()
    kural('Özellik: ' + a.trim(), new RegExp('^' + kacis(a.trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ')).replace(/\\\*$/, '') + '\\*?$'), esit(de), (t: string) => norm(t).includes(norm(de)), (t: string) => norm(t).length >= 3 && norm(de).includes(norm(t)))
  }
  // Mevsim: stok kartındaki mevsim; boşsa ürün adından (yaz, kış, 4 mevsim, all season...) tahmin edilir.
  // sahibinden "4 Mevsim" ya da "Dört Mevsim" yazabilir; ikisi de tutar.
  const mevsimAd = (() => {
    if (v.mevsim) return v.mevsim
    const b = ' ' + kucuk(v.baslik).replace(/[^a-z0-9çğiöşü+]+/g, ' ') + ' '
    // Önce açık yazılanlar, sonra bilinen desen adları (Lassa Snoways = kış, Multiways = 4 mevsim ...).
    if (/ (4|dört|dort) ?mevsim | all ?season | allseason | 4s | 4 seasons | multiways | quatrac | crossclimate | vector 4seasons | cinturato all | kinergy 4s | allweather | all weather /.test(b)) return 'Dört Mevsim'
    if (/ kiş | kis | kişlik | kislik | winter | snow | snoways | alpin | blizzak | nordic | ice | sottozero | wintercontact | ultragrip | snowtrac | winguard | w ?452 /.test(b)) return 'Kış'
    if (/ yaz | yazlik | summer | greenways | driveways | competus | turanza | ecopia | potenza | primacy | energy saver | premiumcontact | ecocontact | efficientgrip | ventus | p ?zero | cinturato p7 | nfera | proxes /.test(b)) return 'Yaz'
    return null
  })()
  const mevsimTutar = (a: string) => (t: string) => {
    const x = norm(t), y = norm(a)
    if (/mevsim/.test(y)) return /mevsim|allseason/.test(x)
    return x === y || (y === 'kiş' && /^kis|^kiş|winter/.test(x)) || (y === 'yaz' && /^yaz|summer/.test(x))
  }
  // Mevsim ne stok kartında ne adda varsa Yaz seçilir (işletme kuralı: eksik bilgi yüzünden ilan atlanmaz, sonradan düzeltilir).
  kural('Mevsim', /mevsim|kullanım/, mevsimAd ? mevsimTutar(mevsimAd) : null, mevsimTutar('Yaz'))
  kural('Ebat', /ebat|boyut/, v.ebat ? (t: string) => t.replace(/\D/g, '') === v.ebat : null)
  // Marka: önce stok kartındaki marka birebir, sonra baş tarafı tutan ("Lassa" ~ "Lassa Tyres"), en son ilan başlığında geçen marka.
  const baslikSoz = ' ' + kucuk(v.baslik).replace(/[^a-z0-9çğiöşü]+/g, ' ').trim() + ' '
  const addaGecer = (t: string) => { const m = kucuk(t).replace(/[^a-z0-9çğiöşü]+/g, ' ').trim(); return m.length >= 2 && !/^(diğer|oem)$/.test(m) && baslikSoz.includes(' ' + m + ' ') }
  const markaBas = (a: string) => (t: string) => { const x = norm(t), y = norm(a); return x.length >= 3 && y.length >= 3 && (x.startsWith(y) || y.startsWith(x)) }
  // Stok kartındaki marka birden çok kelimeyse ("Michelin Alpin") listedeki marka içinde geçiyor olabilir.
  const markaSoz = v.marka ? ' ' + kucuk(v.marka).replace(/[^a-z0-9çğiöşü]+/g, ' ').trim() + ' ' : ''
  const markadaGecer = (t: string) => { const m = kucuk(t).replace(/[^a-z0-9çğiöşü]+/g, ' ').trim(); return m.length >= 3 && !/^(diğer|oem)$/.test(m) && markaSoz.includes(' ' + m + ' ') }
  // Hiçbiri tutmazsa "Diğer" seçilir: marka sahibinden listesinde yoksa ilan bu alanda takılıp kalmasın.
  const digerMarka = (t: string) => /^diğer/.test(kucuk(t).trim())
  kural('Marka', /marka/, v.marka ? esit(v.marka) : null, v.marka ? markaBas(v.marka) : null, v.marka ? markadaGecer : null, addaGecer, digerMarka)
  // Yıl listede yoksa (ya da boşsa) sıfır lastikte içinde bulunulan yıl, ötekilerde 2020 seçilir; alan zorunlu olduğu için boş bırakılmaz.
  kural('Üretim yılı', /üretim yılı|model yılı|yılı/, v.yil ? esit(v.yil) : null, v.magazaGrup === 'lastik' ? esit(String(new Date().getFullYear())) : null, esit('2020'))
  // Yük ve hız endeksi: stok kartında yoksa ilan başlığındaki "91H" gibi yazımdan okunur; o da yoksa en yaygın değer
  // (91, H) tahmini olarak seçilir, listede bulunmazsa ilk seçenek. Bu alanlar ilanı durdurmasın diye boş bırakılmaz.
  const endeks = (' ' + v.baslik.toLocaleUpperCase('tr') + ' ').match(/\s(\d{2,3})\s?([LMNPQRSTUHVWYZ])(?=\s)/)
  const baslikYuk = endeks && Number(endeks[1]) >= 60 && Number(endeks[1]) <= 130 ? endeks[1] : null
  const baslikHiz = baslikYuk && endeks ? endeks[2] : null
  const herhangi = () => true
  kural('Yük endeksi', /yük end/, v.yuk ? esit(v.yuk) : null, baslikYuk ? esit(baslikYuk) : null, esit('91'), herhangi)
  kural('Hız endeksi', /hız end/, v.hiz ? esit(v.hiz) : null, baslikHiz ? esit(baslikHiz) : null, esit('H'), esit('T'), esit('V'), herhangi)
  kural('Çıkma', /çıkma/, esit(v.ikinciEl ? 'Evet' : 'Hayır'))
  kural('Durumu', /durum/, esit(v.ikinciEl ? 'İkinci El' : 'Sıfır'), v.ikinciEl ? (t: string) => /ikinci|2\.? ?el|kullanılmış|çıkma/i.test(t) : (t: string) => /^sıfır|^yeni/i.test(t.trim()))
  kural('Takas', /takas/, esit('Hayır'))
  kural('Bijon sayısı', /bijon say|delik say|bijon adedi/, pcdSayi ? sayiEsit(pcdSayi[1]) : null)
  kural('Bijon aralığı', /pcd|bijon ara|bijon/, v.pcd ? esit(v.pcd) : null, pcdSayi ? (t: string) => norm(t) === norm(pcdSayi[1] + 'x' + pcdSayi[2]) : null, pcdSayi ? sayiEsit(pcdSayi[2]) : null)
  kural('Jant genişliği', /geniş/, v.jantGenislik ? sayiEsit(v.jantGenislik) : null)
  kural('Jant çapı', /çap|inç|inch|ebat|boyut/, v.jantCap ? sayiEsit(v.jantCap) : null)
  kural('Ofset (ET)', /ofset|offset|\bet\b/, v.et ? sayiEsit(v.et) : null)
  kural('Renk', /renk/, v.renk ? esit(v.renk) : null, v.renk ? (t: string) => norm(t).includes(norm(v.renk!)) : null, v.renk ? (t: string) => norm(t).length >= 3 && norm(v.renk!).includes(norm(t)) : null)
  // Malzeme her zaman alaşım seçilir.
  kural('Malzeme', /malzeme/, esit('Alaşım'))

  // Açıklama editörü formdan sonra yüklenebiliyor; en çok 10 saniye beklenir.
  for (let n = 0; n < 40 && !document.querySelector('.ql-editor'); n++) await bekle(250)
  yaz(document.getElementById('title') as HTMLInputElement, v.baslik)
  const olmadi = new Set<string>()
  const ed = document.querySelector('.ql-editor') as HTMLElement | null
  if (ed) {
    ed.innerHTML = ''
    // Hazır görsel şablonu: her satır ortalı bir paragraf, aynı satırdaki görseller yan yana.
    const gorselYaz = () => { for (const satir of v.gorseller ?? []) { const p = document.createElement('p'); p.className = 'ql-align-center'; for (const adres of satir) { const g = document.createElement('img'); g.src = adres; p.appendChild(g) } ed.appendChild(p) } }
    const yaziYaz = () => {
      // Biçim: düzenleyicinin boyut ve yazı tipi listesindeki sıradaki değer sınıf olarak verilir (Quill ql-size-*, ql-font-*).
      const b = v.bicim
      const deger = (ad: string, sira: number): string => {
        const sec = document.querySelector('select.ql-' + ad) as HTMLSelectElement | null
        const liste = sec && sec.options ? [...sec.options].map(o => o.value) : [...document.querySelectorAll('.ql-picker.ql-' + ad + ' .ql-picker-item')].map(e => e.getAttribute('data-value') ?? '')
        return liste[sira] ?? ''
      }
      const boyutSinif = (sira: number) => { const d = deger('size', sira); return d ? 'ql-size-' + d : '' }
      const yaziSinif = b && b.yazi > 0 ? (deger('font', b.yazi) ? 'ql-font-' + deger('font', b.yazi) : '') : ''
      const hiza = b?.hiza === 'orta' ? 'ql-align-center' : b?.hiza === 'sag' ? 'ql-align-right' : ''
      let ilk = true
      for (const satir of v.aciklama.split('\n')) {
        const p = document.createElement('p')
        if (hiza) p.className = hiza
        if (!satir) { p.appendChild(document.createElement('br')); ed.appendChild(p); continue }
        if (!b) { p.textContent = satir; ed.appendChild(p); ilk = false; continue }
        const vurgu = ilk && b.baslikVurgu
        ilk = false
        const span = document.createElement('span')
        span.className = [vurgu ? boyutSinif(Math.min(5, b.boyut + 1)) : b.boyut !== 2 ? boyutSinif(b.boyut) : '', yaziSinif].filter(Boolean).join(' ')
        if (b.renk) span.style.color = b.renk
        span.textContent = satir
        if (b.kalin || vurgu) { const k = document.createElement('strong'); k.appendChild(span); p.appendChild(k) } else p.appendChild(span)
        ed.appendChild(p)
      }
    }
    // Görseller varsa yazıyla birlikte konur: ayara göre yazının üstüne ya da altına; "yalnız görsel" seçildiyse yazı yazılmaz.
    const yer = v.gorselYeri ?? 'alt'
    if (!v.gorseller?.length) yaziYaz()
    else if (yer === 'yalniz') gorselYaz()
    else if (yer === 'ust') { gorselYaz(); ed.appendChild(document.createElement('p')).appendChild(document.createElement('br')); yaziYaz() }
    else { yaziYaz(); ed.appendChild(document.createElement('p')).appendChild(document.createElement('br')); gorselYaz() }
    ed.dispatchEvent(new Event('input', { bubbles: true }))
    // Düzenleyici yazıyı silerse (sayfa yeniden çizerse) iş durur ve kullanıcıya bildirilir.
    await bekle(400)
    if (v.aciklama.trim() && (!v.gorseller?.length || v.gorselYeri !== 'yalniz') && !(ed.innerText || '').trim()) olmadi.add('Açıklama')
  } else olmadi.add('Açıklama')
  const fiyat = document.getElementById('price') as HTMLInputElement | null
  if (fiyat && v.fiyat) yaz(fiyat, String(Math.round(v.fiyat))); else olmadi.add('Fiyat')
  const birim = document.getElementById('priceCurrency') as HTMLSelectElement | null
  if (birim) secEl(birim, t => t === 'TL')
  // Lastik formunda ebat listesi araç tipi seçilince gelir; boşsa Otomobil seçilir.
  const tip = document.getElementById('a3797') as HTMLSelectElement | null
  if (tip && tip.selectedIndex <= 0) secEl(tip, t => /^otomobil/i.test(t))

  // Bağımlı listeler sonradan dolduğu için birkaç tur denenir.
  const dolan = new Set<string>()
  // Jant formu: Türü boşsa Otomobil seçilir. Marka listesi "Üretim" seçimine göre gelir (OEM: araç markaları,
  // Üretici Firma: jant markaları); stok kartındaki marka önce OEM listesinde, bulunmazsa üretici listesinde aranır.
  const jantTip = document.getElementById('a3859') as HTMLSelectElement | null
  const uretim = document.getElementById('a3860') as HTMLSelectElement | null
  const jantMarka = document.getElementById('a3861') as HTMLSelectElement | null
  if (jantTip && uretim && jantMarka) {
    if (jantTip.selectedIndex <= 0) { secEl(jantTip, t => /^otomobil/i.test(t)); await bekle(1500) }
    const listeBekle = async () => { for (let n = 0; n < 15 && jantMarka.options.length <= 1; n++) await bekle(200) }
    // Marka sırası: stok kartındaki marka; yoksa ürün adında/kodunda geçen bir marka; o da yoksa Üretici Firma > Diğer.
    const dene2 = async (uyar: (t: string) => boolean) => {
      for (let i = 1; i < uretim.options.length; i++) {
        if (uretim.selectedIndex !== i) { uretim.selectedIndex = i; uretim.dispatchEvent(new Event('change', { bubbles: true })); await bekle(600) }
        await listeBekle()
        if (secEl(jantMarka, uyar)) return true
      }
      return false
    }
    for (let n = 0; n < 15 && uretim.options.length <= 1; n++) await bekle(200)
    let bulundu = v.marka ? await dene2(esit(v.marka)) : false
    if (!bulundu && v.marka) bulundu = await dene2(markaBas(v.marka))
    if (!bulundu) bulundu = await dene2(addaGecer)
    if (!bulundu) bulundu = await dene2(esit('Diğer'))
    if (bulundu) dolan.add('Marka'); else { olmadi.add('Üretim'); olmadi.add('Marka') }
  }
  for (let tur = 0; tur < 8; tur++) {
    const kutular = [...document.querySelectorAll('select')].filter(s => !/^ql-/.test(s.className) && !['priceCurrency', 'city', 'town', 'quarter', 'postStoreCategory', 'a3797', 'a3859', 'a3860', 'a3861'].includes(s.id)) as HTMLSelectElement[]
    for (const s of kutular) {
      const e = etiket(s)
      if (!e) continue
      const k = kurallar.find(x => !dolan.has(x.ad) && x.etiket.test(e))
      if (!k) continue
      if (k.uyar.some(u => secEl(s, u))) dolan.add(k.ad)
    }
    if (kurallar.every(k => dolan.has(k.ad))) break
    await bekle(400)
  }
  // Yazı kutusu olan özellikler (bazı kategorilerde serbest metin alanları): etiketi tutan kutuya yazılır.
  for (const [a, d] of ozellikListe) {
    if (dolan.has('Özellik: ' + a.trim())) continue
    const hedef = norm(a.replace(/\*$/, ''))
    const kutu2 = ([...document.querySelectorAll('input[type=text],input:not([type]),textarea')] as HTMLInputElement[]).find(el => !!(el.offsetWidth || el.offsetHeight) && !['title', 'price', 'priceCent'].includes(el.id) && norm(etiket(el).replace(/\*$/, '')) === hedef)
    if (kutu2) { yaz(kutu2, String(d).trim()); dolan.add('Özellik: ' + a.trim()) }
  }
  // Zorunlu (*) olup hâlâ boş kalan seçim kutularına standart değer verilir: ilan eksik bilgi yüzünden atlanmaz, sonradan düzeltilir.
  const standart: string[] = []
  for (const s of [...document.querySelectorAll('select')] as HTMLSelectElement[]) {
    if (/^ql-/.test(s.className) || ['priceCurrency', 'city', 'town', 'quarter', 'postStoreCategory'].includes(s.id) || s.closest('.classified-product-safety-content')) continue
    if (!(s.offsetWidth || s.offsetHeight) || s.selectedIndex > 0 || s.options.length < 2) continue
    const e = etiket(s)
    if (!/\*/.test(e)) continue
    const ok = /durum/.test(e) ? secEl(s, (t: string) => /^sıfır|^yeni/i.test(t.trim())) : /takas/.test(e) ? secEl(s, esit('Hayır')) : false
    if (!ok) { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })) }
    standart.push(e.replace(/\*/g, '').trim() + ' = ' + s.options[s.selectedIndex].text.trim())
    await bekle(300)
  }
  if (standart.length) olmadi.add('Standart değer seçildi (' + standart.join(', ') + ')')
  // Mağaza özel kategorisi (mağazanın kendi adlandırdığı liste: "2.EL JANTLAR", "SIFIR LASTİKLER" gibi) ürünün grubuna göre seçilir.
  // postStoreCategory her formda <select> olmayabilir (gizli alan); asıl kutu etiketinden de bulunur.
  const magaza = ([document.getElementById('postStoreCategory'), ...document.querySelectorAll('select')] as (HTMLElement | null)[])
    .find((el): el is HTMLSelectElement => el instanceof HTMLSelectElement && (el.id === 'postStoreCategory' || /mağaza özel|mağaza kategori/.test(etiket(el)))) ?? null
  if (magaza && v.magazaKategori) { const mk = v.magazaKategori; if (!secEl(magaza, esit(mk))) secEl(magaza, (t: string) => norm(t).includes(norm(mk))) }
  else if (magaza && v.magazaGrup) {
    const jantMi = v.magazaGrup.startsWith('jant'), ikinci = v.magazaGrup.endsWith('_2el')
    const tur = (t: string) => jantMi ? /jant/.test(norm(t)) && !/kapa/.test(norm(t)) : /lastik/.test(norm(t)) && !/sensör|sensor|basınç|tpms/.test(norm(t))
    const elMi = (t: string) => /2el|ikinciel|çıkma|cikma|kullanılmış/.test(norm(t))
    const sifirMi = (t: string) => /sıfır|sifir|yeni/.test(norm(t))
    if (!secEl(magaza, t => tur(t) && (ikinci ? elMi(t) : sifirMi(t))) && !ikinci) secEl(magaza, t => tur(t) && !elMi(t))
  }
  // Ürün Güvenliği Bilgileri (sahibinden sıfır ürün ilanlarında ister): Satıcı ve Tedarikçi bölümleri doldurulup
  // her bölümün kendi "Devam Et"ine basılır. Bölümde zaten yazılı değer varsa ve ayarlarda bilgi yoksa ona dokunulmaz.
  iz('ürün güvenliği')
  const guvenlikKok = document.querySelector('.classified-product-safety-content') as HTMLElement | null
  if (guvenlikKok) {
    const g = v.guvenlik
    // Değer, elemanın kendi prototip zincirindeki "value" ayarlayıcısıyla yazılır (Angular formu değişikliği görsün).
    const ayarlayici = (el: Element) => { let p = Object.getPrototypeOf(el); while (p) { const d = Object.getOwnPropertyDescriptor(p, 'value'); if (d?.set) return d.set; p = Object.getPrototypeOf(p) } return null }
    const alanYaz = (el: HTMLInputElement | HTMLTextAreaElement, deger: string) => {
      const koy = ayarlayici(el)
      el.focus(); if (koy) koy.call(el, deger); else el.value = deger
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('blur', { bubbles: true })); el.blur()
    }
    const bolum = (ad: string) => guvenlikKok.querySelector('.classified-product-safety-content__accordion--' + ad) as HTMLElement | null
    const ac = async (b: HTMLElement) => {
      const alan = b.querySelector('input,textarea,select') as HTMLElement | null
      if (alan && (alan.offsetWidth || alan.offsetHeight)) return
      ;(b.querySelector('[slot="header"]') as HTMLElement | null)?.click()
      for (let n = 0; n < 12; n++) { await bekle(250); const a = b.querySelector('input,textarea,select') as HTMLElement | null; if (a && (a.offsetWidth || a.offsetHeight)) return }
    }
    const devamBas = async (b: HTMLElement) => {
      const d = ([...b.querySelectorAll('button')] as HTMLElement[]).find(x => /^\s*devam et\s*$/i.test(x.textContent ?? '') && !!(x.offsetWidth || x.offsetHeight))
      if (d) { d.click(); await bekle(1200) }
    }
    const hataVar = (b: HTMLElement) => ([...b.querySelectorAll('input[aria-invalid="true"], textarea[aria-invalid="true"], select[aria-invalid="true"], input.ng-invalid.ng-touched, textarea.ng-invalid.ng-touched, [class*="error-message"]')] as HTMLElement[])
      .some(e => !!(e.offsetWidth || e.offsetHeight) && !(e as HTMLInputElement).disabled)
    // ad: input name değeri; deger: +sahibindenPro'daki bilgi. Boş alan ve bilgi yoksa eksik sayılır.
    const doldurBolum = async (ad: string, baslik: string, alanlar: [string, string][], tur?: string) => {
      const b = bolum(ad)
      if (!b) return
      await ac(b)
      if (tur) {
        const s = b.querySelector('select') as HTMLSelectElement | null
        if (s && s.selectedIndex <= 0) { if (secEl(s, esit(tur))) await bekle(700); else { olmadi.add(baslik); return } }
      }
      let eksik = false
      for (const [isim, deger] of alanlar) {
        // Dıştaki sui-input kabı da aynı name'i taşır; asıl giriş kutusu alınır.
        const el = b.querySelector('input[name="' + isim + '"], textarea[name="' + isim + '"]') as HTMLInputElement | HTMLTextAreaElement | null
        if (!el) continue
        for (let n = 0; n < 8 && (el.disabled || /is-disabled/.test(el.className)); n++) await bekle(250)
        if (deger) { if (el.value.trim() !== deger.trim()) alanYaz(el, deger) }
        else if (!el.value.trim()) eksik = true
      }
      if (eksik) { olmadi.add(baslik); return }
      await devamBas(b)
      if (hataVar(b)) olmadi.add(baslik)
    }
    await doldurBolum('seller', 'Satıcı bilgileri (ürün güvenliği)', [['name', g?.saticiAd ?? ''], ['email', g?.saticiEposta ?? ''], ['fullAddress', g?.saticiAdres ?? '']])
    iz('ürün güvenliği: tedarikçi')
    await doldurBolum('supplier', 'Tedarikçi bilgileri (ürün güvenliği)', [['supplierName', g?.tedarikciAd ?? ''], ['supplierEmail', g?.tedarikciEposta ?? ''], ['supplierFullAddress', g?.tedarikciAdres ?? '']], g?.tedarikciAd ? g.tedarikciTur : undefined)
  }

  // Formda karşılığı olan ama seçeneği bulunamayan alanlar bildirilir; formda hiç olmayan alanlar sayılmaz.
  const etiketler = [...document.querySelectorAll('select')].map(s => etiket(s as HTMLElement)).filter(Boolean)
  const bosKutular = ([...document.querySelectorAll('select')] as HTMLSelectElement[]).filter(s => s.selectedIndex <= 0).map(s => etiket(s)).filter(Boolean)
  for (const k of kurallar) if (!dolan.has(k.ad) && bosKutular.some(e => k.etiket.test(e)) && !(k.ad === 'Jant çapı' && dolan.has('Ebat'))) olmadi.add(k.ad)
  if (!v.ebat && !v.jantCap && etiketler.some(e => /ebat|boyut/.test(e))) olmadi.add('Ebat')
  if (jantTip) { for (const [ad, deger] of [['Çapı', v.jantCap], ['Genişliği', v.jantGenislik], ['Bijon aralığı', v.pcd], ['Ofset (ET)', v.et], ['Renk', v.renk]] as const) if (!deger) olmadi.add(ad) }

  // İlan fotoğrafları her zaman yatay (4:3) gider: dikey fotoğraf kırpılmaz, iki yanı aynı fotoğrafın bulanık hâliyle doldurulur.
  // Sahibinden yalnız JPG, PNG ve GIF kabul eder. WEBP, AVIF gibi biçimler JPG'ye çevrilir; çevrilemeyen fotoğraf atlanır
  // (yoksa "uygun fotoğraf formatında değil" uyarısı çıkıp yükleme duruyordu).
  const uygun = (t: string) => /^image\/(jpeg|jpg|png|gif)$/.test(t)
  const EN_UZUN = 2000
  // sahibinden'in fotoğraf kuralları (kendi uyarı penceresinden): en az 528x396 piksel, JPG / PNG / GIF, ilan başına en çok 25.
  // Küçük fotoğraf uyarı penceresi açıp formu durdurur; bu yüzden forma eklenmeden önce ayıklanır. Hiç uygun fotoğraf
  // kalmazsa ilan fotoğrafsız gitmesin diye küçük olanlar büyütülerek eklenir.
  const EN_AZ_EN = 528, EN_AZ_BOY = 396
  const kucukler = new WeakSet<Blob>()
  const buyut = async (b: Blob): Promise<Blob | null> => {
    try {
      const g = await createImageBitmap(b)
      const olcek = Math.max(640 / g.width, 480 / g.height, 1)
      const c = document.createElement('canvas'); c.width = Math.round(g.width * olcek); c.height = Math.round(g.height * olcek)
      const x = c.getContext('2d')!
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height); g.close()
      return await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.92))
    } catch { return null }
  }
  const jpgYap = async (g: ImageBitmap): Promise<Blob | null> => {
    // Uzun kenarı 2000 pikseli geçen fotoğraf küçültülür: sahibinden zaten küçültüyor, büyük dosya yüklemeyi yavaşlatıyor.
    const olcek = Math.min(1, EN_UZUN / Math.max(g.width, g.height))
    const c = document.createElement('canvas'); c.width = Math.round(g.width * olcek); c.height = Math.round(g.height * olcek)
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height)
    x.drawImage(g, 0, 0, c.width, c.height)
    return await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.92))
  }
  const yatayYap = async (b: Blob): Promise<Blob | null> => {
    try {
      const g = await createImageBitmap(b)
      if (g.width >= g.height) { const buyuk = Math.max(g.width, g.height) > EN_UZUN, kucuk = g.width < EN_AZ_EN || g.height < EN_AZ_BOY; const y = uygun(b.type) && !buyuk ? b : (await jpgYap(g)) ?? (uygun(b.type) ? b : null); g.close(); if (y && kucuk) kucukler.add(y); return y }
      const h = Math.min(g.height, 1600), olcek = h / g.height, w = Math.round(h * 4 / 3)
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const x = c.getContext('2d')!
      const kapla = Math.max(w / g.width, h / g.height)
      x.filter = 'blur(28px) brightness(0.85)'
      x.drawImage(g, (w - g.width * kapla) / 2, (h - g.height * kapla) / 2, g.width * kapla, g.height * kapla)
      x.filter = 'none'
      x.drawImage(g, (w - g.width * olcek) / 2, 0, g.width * olcek, h)
      g.close()
      const yeni = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.92))
      const y = yeni ?? (uygun(b.type) ? b : null)
      if (y && (w < EN_AZ_EN || h < EN_AZ_BOY || !yeni)) kucukler.add(y)
      return y
    } catch { return uygun(b.type) ? b : null }
  }
  // Fotoğraflar: +sahibindenPro'daki fotoğraflar indirilip forma eklenir. Aynı ilana ikinci kez eklenmez.
  let foto = '', fotoSayi = 0
  // İlan fotoğraflarının kutusu. Ürün Güvenliği bölümündeki paket görseli kutusu (packageImages) da resim kabul eder ve
  // sayfada daha önce gelir; fotoğraflar ona gitmesin diye ilan fotoğrafı kutusu adıyla aranır, paket kutusu hiç seçilmez.
  const dosya = (document.querySelector('input.photo-upload-input[type=file]')
    ?? ([...document.querySelectorAll('input[type=file][accept^="image"]')] as HTMLInputElement[]).find(i => i.name !== 'packageImages' && !i.closest('.classified-product-safety-content'))
    ?? null) as HTMLInputElement | null
  // İşaret ilanın kendi fotoğrafına da bağlıdır: art arda verilen iki ilanın form adresi aynı olsa bile ikincisi fotoğrafsız kalmaz.
  const anahtar = 'sb-foto:' + location.search + ':' + String(v.resimler?.[0] ?? '').split('?')[0].slice(-120)
  if (v.resimler?.length && dosya && !sessionStorage.getItem(anahtar)) {
    try {
      // Fotoğraflar dörder dörder indirilip hazırlanır, forma +sahibindenPro'daki sırayla eklenir. İnmeyen fotoğraf atlanır, kalanlar eklenir.
      const adresler = v.resimler.slice(0, 25)
      const hazirla = async (adres: string): Promise<Blob | null> => {
        try {
          const kes = typeof AbortController === 'function' ? new AbortController() : null
          const sinir = setTimeout(() => kes?.abort(), 20000)
          const r = await fetch(adres, kes ? { signal: kes.signal } : undefined)
          if (!r.ok) { clearTimeout(sinir); return null }
          const ham = await r.blob()
          clearTimeout(sinir)
          if (!/^image\//.test(ham.type)) return null
          const b = await sureli(yatayYap(ham), 15000, uygun(ham.type) ? ham : null)
          return b && uygun(b.type) ? b : null
        } catch { return null }
      }
      const hazirlar: (Blob | null)[] = adresler.map(() => null)
      let sira = 0, biten = 0
      const isci = async () => { while (sira < adresler.length) { const i = sira++; iz(`fotoğraf indiriliyor ${i + 1}/${adresler.length}`); hazirlar[i] = await sureli(hazirla(adresler[i]), 40000, null); kutu(`Fotoğraflar hazırlanıyor ${++biten}/${adresler.length}…`) } }
      await Promise.all([isci(), isci(), isci(), isci()])
      iz('fotoğraflar forma ekleniyor')
      // Kurala uymayan (küçük) fotoğraflar ayıklanır; hiç uygun fotoğraf yoksa küçükler büyütülüp eklenir.
      const uygunVar = hazirlar.some(b => b && !kucukler.has(b))
      let ayiklanan = 0
      for (let i = 0; i < hazirlar.length; i++) {
        const b = hazirlar[i]
        if (!b || !kucukler.has(b)) continue
        if (uygunVar) { hazirlar[i] = null; ayiklanan++ } else hazirlar[i] = await sureli(buyut(b), 15000, null)
      }
      const dt = new DataTransfer()
      let n = 0
      for (const b of hazirlar) if (b) dt.items.add(new File([b], `ilan-${++n}.${b.type.includes('png') ? 'png' : b.type.includes('gif') ? 'gif' : 'jpg'}`, { type: b.type }))
      if (n > 0) {
        dosya.files = dt.files
        dosya.dispatchEvent(new Event('change', { bubbles: true }))
        sessionStorage.setItem(anahtar, '1')
        fotoSayi = n
        foto = `${n} fotoğraf eklendi${ayiklanan ? ` (${ayiklanan} fotoğraf 528x396 pikselden küçük olduğu için eklenmedi)` : ''}${n + ayiklanan < adresler.length ? ` (${adresler.length - n - ayiklanan} fotoğraf indirilemedi)` : ''}, yüklenmesini bekleyin.`
      } else foto = 'Fotoğraflar indirilemedi, elle ekleyin.'
    } catch { foto = 'Fotoğraflar eklenemedi, elle ekleyin.' }
  } else if (!v.resimler?.length) foto = 'Üründe fotoğraf yok, elle ekleyin.'
  else if (sessionStorage.getItem(anahtar)) foto = 'Fotoğraflar daha önce eklenmişti.'

  iz('form doldu')
  if (hazir) return { olmadi: [...olmadi], foto: fotoSayi }
  kutu([
    'Form dolduruldu.',
    olmadi.size ? `Elle seçmeniz gerekenler: ${[...olmadi].join(', ')}` : '',
    foto,
    'Kontrol edip devam edin. (Kapatmak için tıklayın)',
  ].filter(Boolean).join('\n'), false)
}
