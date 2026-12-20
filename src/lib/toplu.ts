// +sahibindenPro toplu yayın motoru. Kopyalanan ilan listesi panodan okunur; ilan verme sitesinde (banaozel.sahibinden.com)
// sayfanın üstüne açılan bir çerçevede ilanlar sırayla verilir: kategori, form, fotoğraflar, önizleme, doping almadan devam, bitiş.
// Hiçbir ödeme yapılmaz: ödeme isteyen sayfada o ilan hata sayılır.
import { DOLDUR_KOD } from './doldur-kod'

export const PANO_ONEK = 'SBPRO:'
export const DEPO = 'sbProIlan'
export const SAHIBINDEN_ADRES = 'https://banaozel.sahibinden.com/ilan-ver/adim-1#sbpro'

const TOPLU_KOD = String.raw`async function sbTopluIlan(onek, depoAd, surum, doldurFabrika) {
  /* Sekme arkada kalınca Chrome sayfa zamanlayıcılarını dakikada bire kadar yavaşlatır ve ilanlar 5 dakikada bitmez.
     Zamanlayıcılar bu yüzden bir işçide (Worker) tutulur; işçi kurulamazsa tarayıcının kendi zamanlayıcısı kullanılır. */
  const yerliKur = window.setTimeout.bind(window), yerliAralik = window.setInterval.bind(window);
  let isci = null; const isler = {}; let isNo = 0;
  try {
    const kod = 'var t={};onmessage=function(e){var m=e.data;if(m.s){clearTimeout(t[m.n]);clearInterval(t[m.n]);delete t[m.n];}else if(m.a){t[m.n]=setInterval(function(){postMessage(m.n);},m.ms);}else{t[m.n]=setTimeout(function(){delete t[m.n];postMessage(m.n);},m.ms);}};';
    const aday = new Worker(URL.createObjectURL(new Blob([kod], { type: 'text/javascript' })));
    const calisti = await new Promise(coz => { const z = yerliKur(() => coz(false), 1500); aday.onmessage = () => { window.clearTimeout(z); coz(true); }; aday.onerror = () => { window.clearTimeout(z); coz(false); }; aday.postMessage({ n: 0, ms: 0 }); });
    if (calisti) { isci = aday; isci.onmessage = (e) => { const i = isler[e.data]; if (!i) return; if (!i.a) delete isler[e.data]; try { i.f(); } catch (h) {} }; } else { try { aday.terminate(); } catch (h) {} }
  } catch (e) { isci = null; }
  const kur = (f, ms, a) => { if (!isci) return a ? yerliAralik(f, ms) : yerliKur(f, ms); const n = ++isNo; isler[n] = { f: f, a: a }; isci.postMessage({ n: n, ms: ms || 0, a: a }); return 'w' + n; };
  const sil = (id) => { if (typeof id === 'string') { const n = Number(id.slice(1)); delete isler[n]; if (isci) isci.postMessage({ n: n, s: 1 }); } else { window.clearTimeout(id); window.clearInterval(id); } };
  const setTimeout = (f, ms) => kur(f, ms, 0), setInterval = (f, ms) => kur(f, ms, 1), clearTimeout = sil, clearInterval = sil;
  /* Duyulmayan bir ses, arkadaki sekmenin ağır yavaşlatılmasını da önler. Kurulamazsa önemsiz. */
  try { const A = window.AudioContext || window.webkitAudioContext; if (A) { const ac = new A(), o = ac.createOscillator(), kz = ac.createGain(); kz.gain.value = 0.0001; o.connect(kz); kz.connect(ac.destination); o.start(); } } catch (e) {}
  const bekle = (ms) => new Promise(r => setTimeout(r, ms));
  const panelId = 'sbp-panel';
  let panel = document.getElementById(panelId);
  const ciz = (baslik, metin, hata, dugmeler) => {
    if (!panel) { panel = document.createElement('div'); panel.id = panelId; panel.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:380px;max-height:70vh;overflow:auto;padding:14px 16px 12px;border-radius:12px;font:14px/1.45 sans-serif;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.35);white-space:pre-line'; document.body.appendChild(panel); }
    panel.style.background = hata ? '#b91c1c' : '#0f2747';
    panel.textContent = '';
    const b = document.createElement('div'); b.textContent = baslik; b.style.cssText = 'font-weight:700;margin-bottom:4px'; panel.appendChild(b);
    const p = document.createElement('div'); p.textContent = metin; panel.appendChild(p);
    const kutu = document.createElement('div'); kutu.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:10px'; panel.appendChild(kutu);
    (dugmeler || []).forEach(d => { const x = document.createElement('button'); x.type = 'button'; x.textContent = d[0]; x.style.cssText = 'padding:6px 10px;border-radius:8px;border:0;font:600 13px sans-serif;cursor:pointer;background:' + (d[2] || '#f5c400') + ';color:#111'; x.onclick = d[1]; kutu.appendChild(x); });
    const s = document.createElement('div'); if (!window.__sbProYerImi) { s.textContent = 'Gömülü kopya çalışıyor (güncel kod alınamadı)'; s.style.cssText = 'margin-top:8px;font-size:11px;opacity:.75'; panel.appendChild(s); } void surum;
  };
  if (!/(^|\.)sahibinden\.com$/.test(location.hostname)) { ciz('+sahibindenPro', "+sahibindenPro sahibinden'de çalışır. +sahibindenPro sayfasında \"Listeyi kopyala ve sahibinden'i aç\"a basıp açılan sekmede yeniden basın.", true); return; }
  /* İlan verme sayfaları banaozel.sahibinden.com'da. Çerçeve aynı sitede olmazsa içine erişilemez; önce oraya geçilir. */
  if (location.hostname !== 'banaozel.sahibinden.com') { ciz('+sahibindenPro', "İlan verme sayfasına geçiliyor. Sayfa açılınca +sahibindenPro'ya yeniden basın.", false); location.href = 'https://banaozel.sahibinden.com/ilan-ver/adim-1#sbpro'; return; }
  if (window.__sbpCalisiyor) { ciz('+sahibindenPro', 'Yayın zaten sürüyor.', false); return; }
  const oku = () => { try { return JSON.parse(localStorage.getItem(depoAd) || 'null'); } catch (e) { return null; } };
  let depoSorun = false;
  const yaz = (x) => { try { localStorage.setItem(depoAd, JSON.stringify(x)); depoSorun = false; } catch (e) { depoSorun = true; } };
  /* Bu tarayıcıda verilen ilanların 30 günlük kaydı: sonucu aktarılamayan (sekme kapanan, liste değişen) bir ürün
     yeni bir listede yeniden gelirse ikinci kez verilmez, eski ilan adresiyle "verilmiş" sayılır. */
  const VERILEN = 'sbProVerilenIlanlar';
  const verilenler = () => { try { const v = JSON.parse(localStorage.getItem(VERILEN) || '{}'); const sinir = Date.now() - 30 * 864e5; Object.keys(v).forEach(u => { if (!v[u] || v[u][1] < sinir) delete v[u]; }); return v; } catch (e) { return {}; } };
  const verildiYaz = (u, adres) => { try { const v = verilenler(); v[u] = [adres || '', Date.now()]; localStorage.setItem(VERILEN, JSON.stringify(v)); } catch (e) { } };
  const yeniDurum = (p) => {
    const v = verilenler(), sonuc = {};
    p.i.forEach(x => { if (v[x.u]) sonuc[x.u] = { tur: 'tamam', adres: v[x.u][0] || null, onceden: true }; });
    return { k: p.k, son: p.son || null, d: p.d, t: p.t || Date.now(), i: p.i, sira: 0, sonuc: sonuc, bitti: false };
  };
  let s = oku();
  let ham = '';
  try { ham = await navigator.clipboard.readText(); } catch (e) { }
  if (ham.startsWith(onek)) {
    let p = null;
    try { p = JSON.parse(ham.slice(onek.length)); } catch (e) { }
    if (p && Array.isArray(p.i) && (!s || s.k !== p.k)) s = yeniDurum(p);
  } else if (!s || s.bitti) {
    const yapistir = window.prompt("+sahibindenPro sayfasında \"Listeyi kopyala\"ya basıp kopyalanan listeyi buraya yapıştırın:") || '';
    if (yapistir.startsWith(onek)) { try { const p = JSON.parse(yapistir.slice(onek.length)); if (p && Array.isArray(p.i) && (!s || s.k !== p.k)) s = yeniDurum(p); } catch (e) { } }
  }
  if (!s || !Array.isArray(s.i) || !s.i.length) { ciz('+sahibindenPro', "İlan listesi bulunamadı. +sahibindenPro sayfasında \"Listeyi kopyala ve sahibinden'i aç\"a basıp açılan sekmede yeniden deneyin.", true); return; }
  if (!s.sonuc) s.sonuc = {};
  /* Yarıda kesilen ilan: formu gönderilmişse (önizleme ve sonrası) yayınlanmış olabilir; çift ilan olmasın diye yeniden verilmez. */
  if (s.suren && !s.sonuc[s.suren.u]) {
    if (s.suren.a >= 3) {
      s.sonuc[s.suren.u] = { tur: 'hata', metin: 'Yayın yarıda kesildi (sekme yenilendi ya da kapandı); ilan yayınlanmış olabilir. İlanlarım sayfasından kontrol edin, yayında değilse yeniden yayınlayın.' };
      const ix = s.i.findIndex(x => x.u === s.suren.u);
      if (ix >= 0 && s.sira <= ix) s.sira = ix + 1;
      if (s.sira >= s.i.length) s.bitti = true;
    }
  }
  s.suren = null;
  yaz(s);
  const sonucAdresi = () => {
    const t = [], h = [];
    s.i.forEach(x => { const r = s.sonuc[x.u]; if (!r) return; if (r.tur === 'tamam') t.push([x.u, r.adres || null]); else h.push([x.u, String(r.metin || '').slice(0, 220)]); });
    return s.d + '#sonuc=' + encodeURIComponent(JSON.stringify({ k: s.k, t: t, h: h }));
  };
  const aktar = () => { s.aktarildi = true; yaz(s); window.open(sonucAdresi(), '_blank'); };
  
  const temizle = () => { if (!s.aktarildi && Object.keys(s.sonuc).length) aktar(); localStorage.removeItem(depoAd); if (panel) panel.remove(); };
  const ozet = () => { const v = Object.values(s.sonuc); return v.filter(r => r.tur === 'tamam').length + ' yayında, ' + v.filter(r => r.tur !== 'tamam').length + ' atlandı'; };
  if (s.bitti) { ciz('+sahibindenPro bitti', ozet() + '.\nSonuç listesini görmek için Sonuçları Aktar\'a basın.', false, [['Sonuçları Aktar', aktar], ['Listeyi Temizle', temizle, '#e5e7eb']]); return; }
  
  if (s.son && Date.now() > s.son) { ciz('+sahibindenPro', '+sahibindenPro kullanım süreniz doldu.', true); return; }
  window.__sbpCalisiyor = true;
  let dur = false;

  const cerceve = document.createElement('iframe');
  cerceve.id = 'sbp-cerceve';
  cerceve.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;border:0;z-index:2147483646;background:#fff';
  document.body.appendChild(cerceve);

  const gorunur = (e) => !!(e && (e.offsetWidth || e.offsetHeight));
  const yazi = (e) => ((e && (e.value || e.textContent)) || '').replace(/\s+/g, ' ').trim();
  const dugmeBul = (d, iyi, kotu) => [].slice.call(d.querySelectorAll('button,a,input[type=submit],input[type=button]')).filter(gorunur).filter(b => { const t = yazi(b); return t.length < 80 && iyi.test(t) && !(kotu && kotu.test(t)); })[0] || null;
  const hataMetni = (d) => {
    let h = [].slice.call(d.querySelectorAll('.error-message,.validation-message,[class*="error-text"],[class*="errorMessage"],.has-error .help-block')).filter(gorunur).map(yazi).filter(t => t && t.length < 200);
    h = h.filter((t, i) => h.indexOf(t) === i).slice(0, 5);
    return h.length ? 'sahibinden şunları istedi: ' + h.join(', ') : '';
  };
  const kartAlani = (d) => [].slice.call(d.querySelectorAll('input[autocomplete^="cc-"],input[name*="cardNumber" i],input[name*="cvv" i],input[id*="cardNumber" i],input[placeholder*="kart numara" i],iframe[src*="payment" i],iframe[src*="odeme" i]')).some(gorunur);
  const odemeSayfasi = (d, sadeceAlan) => { if (kartAlani(d)) return true; if (sadeceAlan) return false; return /kart numarası|kart sahibi|son kullanma tarihi|ödemeyi tamamla/.test((d.body.innerText || '').toLocaleLowerCase('tr')); };
  const hata = (metin) => ({ tur: 'hata', metin: metin });
  /* Gölge DOM'un (shadow root) içine de inen arama. sahibinden'in bazı pencereleri kendi bileşeninin gölge DOM'unda çizilir;
     document.querySelectorAll oraya giremez, düğme hiç bulunmaz. */
  const derin = (kok, sec) => { const r = []; const gez = (k) => { [].slice.call(k.querySelectorAll(sec)).forEach(e => r.push(e)); [].slice.call(k.querySelectorAll('*')).forEach(e => { if (e.shadowRoot) gez(e.shadowRoot); }); }; gez(kok); return r; };
  const ustu = (e) => e.parentElement || (e.getRootNode && e.getRootNode().host) || null;
  /* "İlan Paketiniz Sizin İçin Yeterli mi?" bilgi penceresi (ar-classified-usage-limit-modal): kalan ilan hakkını söyler, yayını
     durdurmasın diye "Tamam" ile kapatılır. Başlık bileşene özellik olarak verilir ve içerik gölge DOM'da durabilir; bu yüzden önce
     bileşenin kendisi aranır, bulunamazsa başlığı ya da yazısı tutan pencerenin "Tamam" düğmesine bakılır.
     Yeri: body > cf-activation-requirements (gölge) > ar-classified-usage-limit-modal > sui-dialog + sui-button. Kategori adımında
     "İlan Ver"e basılınca açılır. */
  const paketUyarisi = (d) => {
    const dugmeSec = 'button,a,input[type=button]';
    const kaplar = derin(d, 'ar-classified-usage-limit-modal');
    for (let n = 0; n < kaplar.length; n++) {
      const k = kaplar[n];
      /* Canlıda görülen yapı: "Tamam" bir <sui-button> bileşenidir; yazı bileşenin kendisinde, asıl <button> ise bileşenin gölge
         DOM'unda ve yazısızdır. Bu yüzden yazıya bileşende bakılır, içteki <button> tıklanır (yalnız o tıklama pencereyi kapatıp ilana geçiriyor). */
      const sb = derin(k, 'sui-button').concat(k.shadowRoot ? derin(k.shadowRoot, 'sui-button') : []).filter(gorunur).filter(x => /^(tamam|devam et)$/i.test(yazi(x)))[0];
      if (sb) return (sb.shadowRoot && sb.shadowRoot.querySelector('button')) || sb;
      const b = derin(k, dugmeSec).concat(k.shadowRoot ? derin(k.shadowRoot, dugmeSec) : []).filter(gorunur).filter(x => /^(tamam|devam et)$/i.test(yazi(x)))[0];
      if (b) return b;
    }
    return derin(d, dugmeSec).filter(gorunur).filter(b => {
      if (!/^tamam$/i.test(yazi(b))) return false;
      let e = ustu(b);
      for (let n = 0; n < 12 && e; n++, e = ustu(e)) {
        const metin = ((e.getAttribute && e.getAttribute('sui-title')) || '') + ' ' + (typeof e.title === 'string' ? e.title : '') + ' ' + (e.textContent || '') + ' ' + ((e.shadowRoot && e.shadowRoot.textContent) || '');
        if (/[iİ]lan paketiniz|ilan daha yayınlanabilir/i.test(metin)) return true;
      }
      return false;
    })[0] || null;
  };
  /* Takılma nedenini bulmak için: o an açık duran pencere bileşenlerinin adları (zaman aşımı mesajına yazılır). */
  const acikPencereler = (d) => { try { const ad = derin(d, '*').filter(e => /modal|dialog/i.test(e.tagName) && (e.open === true || (e.hasAttribute && e.hasAttribute('open')))).map(e => e.tagName.toLowerCase()); return ad.filter((x, i) => ad.indexOf(x) === i).slice(0, 4).join(', '); } catch (e) { return ''; } };

  /* Yayının o anki aşaması; zaman aşımı mesajında yazar. Adım işlevleri de günceller. */
  let asama = '';

  const kategori = async (w, g, ziyaret) => {
    const d = w.document;
    if (/\/ilan-ver\/?$/.test(w.location.pathname)) { w.location.replace(w.location.origin + '/ilan-ver/adim-1'); return null; }
    if (ziyaret('kategori') > 3) return hata('Kategori adımı tekrar tekrar açıldı.');
    /* Önceki ilan hata verip yarım kaldıysa sahibinden kategori listesini göstermeden o yarım ilanın formuna (adım 2) kendisi geçer.
       O zaman burada kategori aranmaz; iş bırakılır, form adımı o yarım ilanı yeni ilanın bilgileriyle doldurur. */
    const gitti = () => { try { return !/adim-1|\/ilan-ver\/?$/.test(w.location.pathname); } catch (e) { return true; } };
    for (let n = 0; n < 60 && !gitti() && !d.querySelector('li span[title]') && !dugmeBul(d, /yeni bir [iİı]lan vermek [iİı]stiyorum/i); n++) await bekle(250);
    if (gitti()) return null;
    const yeni = dugmeBul(d, /yeni bir [iİı]lan vermek [iİı]stiyorum/i);
    if (yeni) { yeni.click(); await bekle(1500); }
    if (gitti()) return null;
    const yol = g.kat || [];
    if (!yol.length) return hata('Kategori yolu gelmedi.');
    for (let i = 0; i < yol.length; i++) {
      let li = null;
      for (let k = 0; k < 30 && !li; k++) { if (gitti()) return null; li = [].slice.call(d.querySelectorAll('li')).filter(e => { const sp = e.querySelector('span[title]'); return gorunur(e) && sp && sp.title === yol[i]; }).pop() || null; if (!li) await bekle(250); }
      if (gitti()) return null;
      if (!li) return hata('Kategori bulunamadı: ' + yol[i] + '. sahibinden kategori listesini göstermedi.');
      li.click(); await bekle(1200);
    }
    let ver = null;
    for (let j = 0; j < 20 && !ver; j++) { ver = d.querySelector('.classified-submit-button'); if (!gorunur(ver)) { ver = null; await bekle(250); } }
    if (!ver) return hata('"İlan Ver" düğmesi çıkmadı.');
    ver.click();
    return null;
  };
  const detay = async (w, g, ziyaret) => {
    const d = w.document;
    for (let n = 0; n < 40 && !d.getElementById('title'); n++) await bekle(250);
    /* Açılan form yarım kalmış başka bir ilanınsa kategorisi farklı olabilir (jant ilanı için lastik formu). Öyleyse kategori
       "Değiştir" ile yeniden seçtirilir; yanlış kategoriye ilan verilmez. Lastik formunda a3797, jant formunda a3859 alanı bulunur. */
    const istenen = (g.kat || [])[(g.kat || []).length - 1];
    const jantFormu = !!d.getElementById('a3859'), lastikFormu = !!d.getElementById('a3797');
    if ((istenen === 'Jant' && lastikFormu && !jantFormu) || (istenen === 'Lastik' && jantFormu && !lastikFormu)) {
      const dg = ziyaret('kategoriDegis') > 2 ? null : dugmeBul(d, /^değiştir$/i);
      if (!dg) return hata('Yarım kalmış bir ilanın formu açıldı ve kategorisi farklı (' + (lastikFormu ? 'Lastik' : 'Jant') + '); kategori değiştirilemedi. sahibinden\'de yarım ilanı silip yeniden deneyin.');
      dg.click();
      return null;
    }
    const kac = ziyaret('detay');
    if (kac > 1) return hata((hataMetni(d) || 'sahibinden bazı alanları eksik buldu.'));
    const doldur = doldurFabrika(w, d, w.location, w.navigator, w.fetch.bind(w), w.Event, w.File, w.DataTransfer, w.Blob, w.HTMLInputElement, w.HTMLSelectElement, setTimeout);
    const sonuc = await Promise.race([doldur('', g.v), new Promise(r => setTimeout(() => r('sure'), 200000))]);
    if (sonuc === 'sure') return hata('Form 200 saniyede doldurulamadı. Kaldığı yer: ' + (w.__sbIz || 'bilinmiyor') + '.');
    if (!sonuc) return hata('Form doldurulamadı.');
    /* Eksik alan yüzünden ilan atlanmaz: form yine de gönderilir, kararı sahibinden verir. Kabul etmezse neden aşağıda yazılır. */
    const eksikler = sonuc.olmadi || [];
    const eksikNotu = eksikler.length ? ' Doldurulamayan alanlar: ' + eksikler.join(', ') + '.' + (eksikler.some(a => /güvenliği/.test(a)) ? ' +sahibindenPro sayfasındaki Ürün Güvenliği bilgilerini doldurun.' : '') : '';
    if (sonuc.foto > 0) {
      asama = 'fotoğrafların yüklenmesi bekleniyor';
      for (let t = 0; t < 180; t++) {
        const kart = [].slice.call(d.querySelectorAll('.photo-media-card'));
        const hazir = kart.filter(c => /has-image/.test(c.className) && !c.querySelector('.loading,.spinner,[class*="progress"]')).length;
        const uyari = [].slice.call(d.querySelectorAll('button')).filter(b => gorunur(b) && /^kapat$/i.test(yazi(b)) && /eklenemedi|çok küçük|uygun fotoğraf|yüklenemedi/i.test(yazi(b.closest('[role=dialog],[class*=modal],[class*=dialog],[class*=popup]') || b.parentElement.parentElement)))[0];
        if (uyari) { uyari.click(); sonuc.foto = Math.max(0, sonuc.foto - 1); await bekle(500); continue; }
        if (hazir >= sonuc.foto && hazir === kart.length) break;
        await bekle(500);
      }
      await bekle(800);
    }
    asama = 'formda Devam Et';
    const kural = d.querySelector('input[name="postRulesCheckControl"]');
    if (kural && !kural.checked) { kural.click(); await bekle(300); }
    const devam = d.querySelector('button.classified-submit-button') || dugmeBul(d, /^devam et$/i);
    if (!devam) return hata('"Devam Et" düğmesi bulunamadı.' + eksikNotu);
    devam.click();
    for (let t = 0; t < 30; t++) { await bekle(500); try { if (!/adim-2/.test(w.location.pathname)) return null; } catch (e) { return null; } }
    return hata((hataMetni(d) || 'sahibinden formu kabul etmedi.') + eksikNotu);
  };
  const onizleme = async (w, g, ziyaret) => {
    const d = w.document;
    if (ziyaret('onizleme') > 2) return hata('Önizleme adımı geçilemedi.');
    await bekle(1500);
    if (odemeSayfasi(d, true)) return hata('Bu adımda ödeme isteniyor, +sahibindenPro ödeme yapmaz.');
    let b = null;
    for (let n = 0; n < 30 && !b; n++) {
      b = [].slice.call(d.querySelectorAll('button.btn-primary')).filter(x => gorunur(x) && /^devam et$/i.test(yazi(x)))[0] || dugmeBul(d, /onayla|devam et|ilanı yayınla|yayınla|ilerle/i, /düzenle|geri|vazgeç|doping al|satın al|sepet/i);
      if (!b) await bekle(300);
    }
    if (!b) return hata('Önizlemede onay düğmesi bulunamadı.');
    b.click();
    return null;
  };
  const doping = async (w, g, ziyaret) => {
    const d = w.document;
    if (ziyaret('doping') > 2) return hata('Doping adımı geçilemedi.');
    await bekle(1500);
    if (odemeSayfasi(d)) return hata('Bu adımda ödeme isteniyor, +sahibindenPro ödeme yapmaz.');
    [].slice.call(d.querySelectorAll('input[type=checkbox]:checked')).forEach(c => { if (gorunur(c.closest('label,div') || c) && !/postRules|contactPreference/i.test(c.name || '')) c.click(); });
    await bekle(500);
    const kotu = /satın al|sepete|öde|ödeme|doping al(?!madan)|dopingleri al|seçtiklerimi/i;
    let b = null;
    for (let n = 0; n < 30 && !b; n++) {
      b = dugmeBul(d, /doping(siz| almadan| istemiyorum)|almadan devam|istemiyorum|^atla$/i, kotu) || dugmeBul(d, /^(devam et|ilanı yayınla|yayınla|onayla|ilerle)$/i, kotu) || dugmeBul(d, /devam et|ilanı yayınla|yayınla/i, kotu);
      if (!b) await bekle(300);
    }
    if (!b) return hata('Doping adımında devam düğmesi bulunamadı.');
    b.click();
    return null;
  };
  const tebrik = async (w) => {
    const d = w.document;
    let no = null;
    for (let n = 0; n < 20 && !no; n++) {
      const m = /ilan no\s*:?\s*(\d{8,12})/i.exec(d.body.innerText || '');
      no = m ? m[1] : (/classifiedId=(\d{8,12})/.exec(w.location.search) || [])[1] || (/\/(\d{8,12})(\/|$)/.exec(w.location.pathname) || [])[1] || null;
      if (!no) await bekle(300);
    }
    if (!/ilanınız yayına alınmıştır|tebrikler/i.test(d.body.innerText || '')) return hata('Son sayfada yayın onayı görülmedi. İlanlarım sayfasından kontrol edin.');
    return { tur: 'tamam', adres: no ? 'https://www.sahibinden.com/ilan/' + no + '/detay' : null };
  };
  const ADIM = { 1: kategori, 2: detay, 3: onizleme, 4: doping, 5: tebrik };

  const ilanVer = (g) => new Promise(coz => {
    const sayac = {};
    const ziyaret = (a) => { sayac[a] = (sayac[a] || 0) + 1; return sayac[a]; };
    let son = '', calisiyor = false, bitti = false, erisilemez = 0;
    const bitir = (r) => { if (bitti) return; bitti = true; clearInterval(tik); clearTimeout(zaman); coz(r); };
    asama = 'başlıyor'; const izOku = () => { try { return (cerceve.contentWindow && cerceve.contentWindow.__sbIz) || ''; } catch (e) { return ''; } }; const zaman = setTimeout(() => bitir(hata('İlan 5 dakikada tamamlanmadı. Kaldığı yer: ' + asama + (izOku() ? ' / ' + izOku() : '') + '.' + (s.suren && s.suren.a >= 3 ? ' İlan yayınlanmış olabilir; İlanlarım sayfasından kontrol edin.' : '') + (() => { try { const ap = acikPencereler(cerceve.contentWindow.document); return ap ? ' Açık kalan pencere: ' + ap + '.' : ''; } catch (e) { return ''; } })())), 5 * 60000);
    /* Önceki ilanın sayfası işaretlenir: yeni sayfa yüklenene kadar eski sayfada adım çalıştırılmaz (eski form doldurulmaz, eski bitiş sayfası yeni ilanın sonucu sayılmaz). */
    try { cerceve.contentWindow.__sbtEski = 1; } catch (e) {}
    cerceve.src = location.origin + '/ilan-ver/adim-1';
    const tik = setInterval(async () => {
      if (dur) { bitir(hata('Durduruldu.')); return; }
      let w, p, q;
      try { w = cerceve.contentWindow; p = w.location.pathname; q = w.location.search; erisilemez = 0; if (!w.document || !w.document.body || w.document.readyState === 'loading' || w.__sbtEski) return; } catch (e) { if (++erisilemez > 20) bitir(hata('sahibinden sayfayı başka bir adrese taşıdı, çerçeveye erişilemedi.')); return; }
      /* Paket bilgi penceresi adım işlevi çalışırken de açılabilir; her turda bakılıp kapatılır. */
      try { const pk = paketUyarisi(w.document); if (pk) pk.click(); } catch (e) {}
      /* Yarım kalmış ilan sorusu çıkarsa her adımda "Hayır, Yeni Bir İlan Vermek İstiyorum" seçilir. */
      const yeni = calisiyor ? null : dugmeBul(w.document, /yeni bir [iİı]lan vermek [iİı]stiyorum/i);
      if (yeni) { calisiyor = true; yeni.click(); await bekle(1500); son = ''; calisiyor = false; return; }
      let adim = /adim-1/.test(p) || /\/ilan-ver\/?$/.test(p) ? 1 : /adim-2|detay/.test(p) ? 2 : /adim-3|onizleme/.test(p) ? 3 : /adim-4|doping/.test(p) ? 4 : /adim-5|tebrik|basari|tamamlandi/.test(p) ? 5 : 0;
      /* Bitiş sayfasının adresi tanınmasa da yayın onayı yazıyorsa ilan bitmiştir. */
      if (!adim && /ilanınız yayına alınmıştır/i.test(w.document.body.innerText || '')) adim = 5;
      const anahtar = adim + p + q;
      if (!adim || calisiyor || anahtar === son) return;
      calisiyor = true; son = anahtar;
      if (s.suren && adim > s.suren.a) { s.suren.a = adim; yaz(s); } asama = ['', 'kategori seçimi', 'ilan formu', 'önizleme', 'doping', 'bitiş'][adim] || '';
      try { const r = await ADIM[adim](w, g, ziyaret); if (r) bitir(r); } catch (e) { bitir(hata('Beklenmeyen hata: ' + (e && e.message || e))); }
      calisiyor = false;
    }, 1000);
  });

  const durDugme = ['Durdur', () => { dur = true; }, '#e5e7eb'];
  for (let n = s.sira; n < s.i.length && !dur; n++) {
    const g = s.i[n];
    if (s.sonuc[g.u] && s.sonuc[g.u].tur === 'tamam') { s.sira = n + 1; continue; }
    if (s.son && Date.now() > s.son) { ciz('+sahibindenPro', '+sahibindenPro kullanım süreniz doldu. Yayın durdu.', true); break; }
    s.suren = { u: g.u, a: 0 }; yaz(s);
    ciz('+sahibindenPro · ' + (n + 1) + ' / ' + s.i.length, g.ad + '\nİlan veriliyor… (' + ozet() + ')' + (depoSorun ? '\nUyarı: ilerleme tarayıcıya kaydedilemedi (site deposu dolu ya da kapalı). Sekme kapanırsa kaldığı yerden sürmez; sekmeyi kapatmayın.' : ''), false, [durDugme]);
    const r = await ilanVer(g);
    if (r && r.tur === 'tamam') verildiYaz(g.u, r.adres);
    s.sonuc[g.u] = r; s.sira = n + 1; s.suren = null; yaz(s);
    if (dur) break;
  }
  window.__sbpCalisiyor = false;
  cerceve.remove();
  if (s.sira >= s.i.length) { s.bitti = true; yaz(s); }
  const atlananlar = s.i.filter(x => s.sonuc[x.u] && s.sonuc[x.u].tur !== 'tamam').slice(0, 8).map(x => '- ' + x.ad + ': ' + s.sonuc[x.u].metin).join('\n');
  ciz(s.bitti ? '+sahibindenPro bitti' : '+sahibindenPro durdu', ozet() + '.' + (atlananlar ? '\nAtlananlar:\n' + atlananlar : '') + (s.bitti ? '\nBu sekme birkaç saniye içinde sonuç listesine geçecek.' : '\nYeniden başlatmak için yer imine tekrar basın.'), false, [['Sonuçları Aktar', aktar]].concat(s.bitti ? [['Listeyi Temizle', temizle, '#e5e7eb']] : []));
  /* Açılır pencere tıklama olmadan engellenir; bu yüzden bitince sekmenin kendisi sonuç sayfasına götürülür. */
  if (s.bitti) { s.aktarildi = true; yaz(s); setTimeout(() => { location.href = sonucAdresi(); }, 4000); }
}`

const FABRIKA = `function (window, document, location, navigator, fetch, Event, File, DataTransfer, Blob, HTMLInputElement, HTMLSelectElement, setTimeout) { return (${DOLDUR_KOD}); }`

export const SURUM = 1

/** Yer imi gövdesi (javascript: ve void 0 olmadan). */
export const topluGovde = () =>
  `(${TOPLU_KOD.replace(/\n\s*/g, ' ')})(${JSON.stringify(PANO_ONEK)},${JSON.stringify(DEPO)},${SURUM},${FABRIKA})`
