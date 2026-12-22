// Mağaza çekme motoru. Yer imi, mağaza sayfasında (ad.sahibinden.com) ilan numaralarını toplar, sonra www.sahibinden.com'da
// ilanları tek tek okuyup kullanıcının panosuna verir. Hepsi kullanıcının kendi tarayıcısında ve oturumunda çalışır.
// sahibinden kontrol sayfası çıkarırsa çekim durur ve kaldığı yer saklanır; kontrol aşılmaya çalışılmaz.
// Satıcı adı ve telefonu alınmaz.
export const CEKIM_ONEK = 'SBPCEK:'
export const CEKIM_ISARET = '#sbpcek'
const CEKIM_DEPO = 'sbProCekim'

/** Bu sayfada mağaza çekimi mi çalışmalı, ilan yayını mı? Yer imi kodu buna göre dallanır. */
export const CEKIM_MI = `(function(){var h=location.hostname;if(!/(^|\\.)sahibinden\\.com$/.test(h)||h==='banaozel.sahibinden.com')return false;if(location.hash.indexOf('${CEKIM_ISARET}')===0)return true;if(h==='www.sahibinden.com'){try{return !!localStorage.getItem('${CEKIM_DEPO}');}catch(e){return false;}}return !!document.querySelector('.classified-count');})()`

const CEKIM_KOD = String.raw`async function sbMagazaCek(onek, isaret, depoAd, site) {
  const ARA = 3000;
  const bekle = (ms) => new Promise(r => setTimeout(r, ms));
  const temiz = (t) => (t || '').replace(/\s+/g, ' ').trim();
  let panel = document.getElementById('sbp-panel');
  const ciz = (baslik, metin, hata, dugmeler) => {
    if (!panel) { panel = document.createElement('div'); panel.id = 'sbp-panel'; panel.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:380px;max-height:70vh;overflow:auto;padding:14px 16px 12px;border-radius:12px;font:14px/1.45 sans-serif;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.35);white-space:pre-line;text-align:left'; document.body.appendChild(panel); }
    panel.style.background = hata ? '#b91c1c' : '#0f2747'; panel.textContent = '';
    const b = document.createElement('div'); b.textContent = baslik; b.style.cssText = 'font-weight:700;margin-bottom:4px'; panel.appendChild(b);
    const p = document.createElement('div'); p.textContent = metin; panel.appendChild(p);
    const k = document.createElement('div'); k.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:10px'; panel.appendChild(k);
    (dugmeler || []).forEach(d => { const x = document.createElement('button'); x.type = 'button'; x.textContent = d[0]; x.style.cssText = 'padding:6px 10px;border-radius:8px;border:0;font:600 13px sans-serif;cursor:pointer;background:' + (d[2] || '#f5c400') + ';color:#111'; x.onclick = d[1]; k.appendChild(x); });
  };
  if (window.__sbpCekiyor) return;
  const AD = '+sahibindenPro · Mağaza çek';
  const KONTROL = 'sahibinden bir kontrol ya da giriş sayfası gösterdi, çekim durdu. Sayfayı yenileyin, sahibinden ne istiyorsa kendiniz tamamlayın, sonra yer imine yeniden basın.';
  /* Sayfayı aynı oturumla okur. Kontrol, giriş ya da engel sayfasında 'engel' fırlatır. */
  const sayfaAl = async (adres) => {
    let r;
    try { r = await fetch(adres, { credentials: 'include' }); }
    catch (e) { await bekle(5000); try { r = await fetch(adres, { credentials: 'include' }); } catch (e2) { throw new Error('engel'); } }
    const y = new URL(r.url || adres, location.href);
    if (r.status === 403 || r.status === 429 || /^\/(cs|giris|olagan)/.test(y.pathname) || y.hostname !== location.hostname) throw new Error('engel');
    if (r.status >= 500) throw new Error('engel');
    const t = await r.text();
    if (/<title>[^<]*(Yükleniyor|olağan dışı)/i.test(t)) throw new Error('engel');
    return { durum: r.status, adres: y, d: new DOMParser().parseFromString(t, 'text/html') };
  };

  /* 1. adım: mağaza sayfasında ilan numaraları toplanır. */
  if (location.hostname !== 'www.sahibinden.com' && location.hostname !== 'sahibinden.com') {
    const magaza = location.hostname.split('.')[0];
    const nolar = [];
    const topla = (d) => { let yeni = 0; [].slice.call(d.querySelectorAll('a[href*="/ilan/"]')).forEach(a => { const m = /-(\d{8,12})\/detay/.exec(a.getAttribute('href') || ''); if (m && nolar.indexOf(m[1]) < 0) { nolar.push(m[1]); yeni++; } }); return yeni; };
    const sonraki = (d, taban) => { const a = [].slice.call(d.querySelectorAll('a.prevNextBut')).filter(x => /sonraki/i.test((x.title || '') + x.textContent))[0]; if (!a) return null; const u = new URL(a.getAttribute('href'), taban); return u.hostname === location.hostname ? u.href : null; };
    const toplam = Number(temiz((document.querySelector('.classified-count') || {}).textContent).replace(/\D/g, '')) || 0;
    window.__sbpCekiyor = true;
    let dur = false, not = '';
    try {
      let d = document, taban = location.href;
      const ilk = new URL(location.href);
      if (Number(ilk.searchParams.get('pagingOffset') || 0) > 0) { ilk.searchParams.set('pagingOffset', '0'); ilk.hash = ''; taban = ilk.href; d = (await sayfaAl(taban)).d; }
      topla(d);
      let bos = 0;
      for (let n = 0; n < 200 && !dur; n++) {
        const s = sonraki(d, taban);
        if (!s) break;
        ciz(AD, 'İlan listesi okunuyor: ' + nolar.length + (toplam ? ' / ' + toplam : ''), false, [['Durdur', () => { dur = true; }, '#e5e7eb']]);
        await bekle(1500);
        d = (await sayfaAl(s)).d; taban = s;
        if (topla(d)) bos = 0; else if (++bos > 1) break;
      }
    } catch (e) { not = e.message === 'engel' ? KONTROL : 'Liste okunamadı: ' + e.message; }
    window.__sbpCekiyor = false;
    if (!nolar.length) { ciz(AD, not || 'Bu sayfada ilan bulunamadı.', true); return; }
    const eksik = toplam && nolar.length < toplam ? '\nMağazada ' + toplam + ' ilan görünüyor, ' + nolar.length + ' tanesi listelendi.' : '';
    const dk = Math.max(1, Math.round(nolar.length * (ARA + 1000) / 60000));
    ciz(AD, nolar.length + ' ilan bulundu.' + eksik + (not ? '\n' + not : '') + '\nDetaylar yaklaşık ' + dk + ' dakika sürer. Devam\'a basın, açılan sayfada yer imine bir kez daha basın.', !!not, [['Devam', () => { location.href = 'https://www.sahibinden.com/ilan/' + nolar[0] + '/detay' + isaret + '=' + encodeURIComponent(magaza + ':' + nolar.join(',')); }]]);
    return;
  }

  /* 2. adım: ilanlar www.sahibinden.com'da tek tek okunur. */
  const oku = () => { try { return JSON.parse(localStorage.getItem(depoAd) || 'null'); } catch (e) { return null; } };
  let depoSorun = false;
  const yaz = (x) => { try { localStorage.setItem(depoAd, JSON.stringify(x)); depoSorun = false; } catch (e) { depoSorun = true; } };
  let s = oku();
  if (location.hash.indexOf(isaret + '=') === 0) {
    let g = ''; try { g = decodeURIComponent(location.hash.slice(isaret.length + 1)); } catch (e) {}
    const m = /^([a-z0-9-]+):([\d,]+)$/i.exec(g);
    if (m) {
      const ayni = s && s.m === m[1] && Date.now() - s.t < 864e5 ? s : null;
      s = { m: m[1], t: ayni ? ayni.t : Date.now(), n: m[2].split(',').filter(Boolean), i: ayni ? ayni.i : {}, h: {} };
      yaz(s);
      history.replaceState(null, '', location.pathname + location.search);
    }
  }
  if (!s || !Array.isArray(s.n) || !s.n.length) { ciz(AD, 'İlan listesi bulunamadı. Önce mağaza sayfasında yer imine basın.', true); return; }

  const metinYap = (kok) => {
    let c = '';
    const gez = (e) => { [].slice.call(e.childNodes).forEach(x => { if (x.nodeType === 3) { c += x.textContent.replace(/\s+/g, ' '); return; } if (x.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(x.tagName)) return; if (x.tagName === 'BR') { c += '\n'; return; } const blok = /^(P|DIV|LI|UL|OL|H[1-6]|TR|TABLE)$/.test(x.tagName); if (blok && c && !/\n$/.test(c)) c += '\n'; gez(x); if (blok && !/\n$/.test(c)) c += '\n'; }); };
    gez(kok);
    return c.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  };
  const fotolariBul = (d, no) => {
    const r = [];
    const html = d.documentElement.innerHTML;
    const re = /https?:\/\/(i\d*\.shbdn\.com\/photos\/(?:\d+\/)+)(?:[a-z]+\d*_)?(\d{8,12}[a-z0-9]{2,5})\.(?:jpe?g|avif|webp|png)/gi;
    let m; while ((m = re.exec(html))) { if (m[2].indexOf(no) !== 0) continue; const x = 'https://' + m[1] + '|' + m[2]; if (r.indexOf(x) < 0) r.push(x); }
    return r;
  };
  const varMi = async (adres) => { try { const r = await fetch(adres, { method: 'GET' }); if (!r.ok) return false; await r.blob(); return true; } catch (e) { return false; } };
  const ilanOku = async (no) => {
    const c = await sayfaAl('https://' + location.hostname + '/ilan/' + no + '/detay');
    const d = c.d, bas = d.querySelector('.classifiedDetailTitle h1');
    if (!bas || c.adres.pathname.indexOf(no) < 0) return null;
    const oz = [];
    [].slice.call(d.querySelectorAll('.classifiedInfoList .classifiedInfoItem, ul.classifiedInfoList li')).forEach(e => { const a = e.querySelector('dt,strong'), v = e.querySelector('dd,span'); if (a && v && temiz(a.textContent)) oz.push([temiz(a.textContent), temiz(v.textContent)]); });
    const f = temiz((d.querySelector('.classifiedPriceValue') || d.querySelector('.classifiedInfo h3') || {}).textContent);
    const fm = /([\d.]+)(?:,\d+)?\s*(TL|₺|USD|\$|EUR|€|GBP|£)/i.exec(f);
    const kat = [].slice.call(d.querySelectorAll('.search-result-bc li.bc-item a')).filter(a => !a.closest('.bc-tooltip')).map(a => temiz(a.title || a.textContent)).filter(Boolean);
    const ac = d.querySelector('#classifiedDescription');
    const ham = fotolariBul(d, no);
    const boy = ham.length && await varMi(ham[0].replace('|', 'x16_') + '.jpg') ? 'x16_' : 'x5_';
    return { no: no, b: temiz(bas.textContent), f: fm ? Number(fm[1].replace(/\./g, '')) : null, p: fm ? fm[2].toUpperCase() : '', k: kat.filter((x, i) => kat.indexOf(x) === i), o: oz, a: ac ? metinYap(ac) : '', r: ham.map(x => x.replace('|', boy) + '.jpg') };
  };

  const liste = () => s.n.filter(n => s.i[n]).map(n => s.i[n]);
  const veri = () => onek + JSON.stringify({ m: s.m, t: s.t, i: liste(), h: Object.keys(s.h).map(n => [n, s.h[n]]) });
  const indir = (b, ad) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ad; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  const kopyala = async () => {
    try { await navigator.clipboard.writeText(veri()); window.open(site + '/#magaza', '_blank'); bitisCiz('Kopyalandı. +sahibindenPro sayfasında "Çekilenleri al"a basın.'); }
    catch (e) { bitisCiz('Panoya kopyalanamadı. "Dosya indir"e basıp dosyayı +sahibindenPro sayfasında seçin.'); }
  };

  /* Sıkıştırmasız ZIP yazıcısı (JPG zaten sıkışıktır). Dosya düzeni: ilanNo/01.jpg */
  const tablo = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tablo[n] = c >>> 0; }
  const crc = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = tablo[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const zipYap = (dosyalar) => {
    const parca = [], merkez = []; let yer = 0, mBoy = 0;
    dosyalar.forEach(x => {
      const ad = new TextEncoder().encode(x.ad);
      const y = new DataView(new ArrayBuffer(30)); y.setUint32(0, 0x04034b50, true); y.setUint16(4, 20, true); y.setUint16(12, 33, true); y.setUint32(14, x.crc, true); y.setUint32(18, x.boy, true); y.setUint32(22, x.boy, true); y.setUint16(26, ad.length, true);
      const m = new DataView(new ArrayBuffer(46)); m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); m.setUint16(6, 20, true); m.setUint16(14, 33, true); m.setUint32(16, x.crc, true); m.setUint32(20, x.boy, true); m.setUint32(24, x.boy, true); m.setUint16(28, ad.length, true); m.setUint32(42, yer, true);
      parca.push(y.buffer, ad, x.blob); merkez.push(m.buffer, ad); yer += 30 + ad.length + x.boy; mBoy += 46 + ad.length;
    });
    const s2 = new DataView(new ArrayBuffer(22)); s2.setUint32(0, 0x06054b50, true); s2.setUint16(8, dosyalar.length, true); s2.setUint16(10, dosyalar.length, true); s2.setUint32(12, mBoy, true); s2.setUint32(16, yer, true);
    return new Blob(parca.concat(merkez, [s2.buffer]), { type: 'application/zip' });
  };
  const fotoIndir = async () => {
    if (window.__sbpCekiyor) return;
    window.__sbpCekiyor = true;
    let dur = false, dosyalar = [], boy = 0, no = 1, inen = 0, olmayan = 0;
    const isler = []; liste().forEach(x => x.r.forEach((u, n) => isler.push([x.no + '/' + String(n + 1).padStart(2, '0') + '.jpg', u])));
    const bosalt = () => { if (!dosyalar.length) return; indir(zipYap(dosyalar), s.m + '-fotograflar-' + (no++) + '.zip'); dosyalar = []; boy = 0; };
    for (let n = 0; n < isler.length && !dur; n += 4) {
      ciz(AD, 'Fotoğraflar indiriliyor: ' + inen + ' / ' + isler.length + '\nSekmeyi kapatmayın. Birden çok dosya inerse tarayıcının iznini onaylayın.', false, [['Durdur', () => { dur = true; }, '#e5e7eb']]);
      const g = await Promise.all(isler.slice(n, n + 4).map(async (x) => { try { const r = await fetch(x[1]); if (!r.ok) return null; const b = await r.blob(); return { ad: x[0], blob: b, boy: b.size, crc: crc(new Uint8Array(await b.arrayBuffer())) }; } catch (e) { return null; } }));
      g.forEach(x => { if (x) { dosyalar.push(x); boy += x.boy; inen++; } else olmayan++; });
      if (boy > 200e6) bosalt();
      await bekle(300);
    }
    bosalt();
    window.__sbpCekiyor = false;
    bitisCiz(inen + ' fotoğraf indirildi' + (olmayan ? ', ' + olmayan + ' tanesi alınamadı' : '') + '. Klasör adları ilan numarasıdır.');
  };
  const temizle = () => { localStorage.removeItem(depoAd); if (panel) panel.remove(); };
  const bitisCiz = (ek, hata) => {
    const al = liste(), kalan = s.n.filter(n => !s.i[n] && !s.h[n]).length, atl = Object.keys(s.h).length;
    const foto = al.reduce((t, x) => t + x.r.length, 0);
    ciz(AD + ' · ' + s.m, al.length + ' ilan, ' + foto + ' fotoğraf bilgisi hazır.' + (kalan ? '\n' + kalan + ' ilan kaldı.' : '') + (atl ? '\n' + atl + ' ilan okunamadı.' : '') + (ek ? '\n' + ek : ''), hata,
      [].concat(kalan ? [['Devam et', () => cek()]] : [], al.length ? [['Kopyala ve dön', kopyala], ['Fotoğrafları indir (ZIP)', fotoIndir], ['Dosya indir', () => indir(new Blob([veri()], { type: 'text/plain' }), s.m + '-ilanlar.txt'), '#e5e7eb']] : [], [['Temizle', temizle, '#e5e7eb']]));
  };
  const cek = async () => {
    if (window.__sbpCekiyor) return;
    window.__sbpCekiyor = true;
    let dur = false, ust = 0, not = '', hata = false;
    const is = s.n.filter(n => !s.i[n] && !s.h[n]);
    for (let k = 0; k < is.length && !dur; k++) {
      const no = is[k];
      ciz(AD + ' · ' + s.m, 'İlanlar okunuyor: ' + liste().length + ' / ' + s.n.length + '\nSekmeyi kapatmayın. Durdurursanız kaldığı yerden sürer.' + (depoSorun ? '\nUyarı: ilerleme tarayıcıya kaydedilemiyor (depo dolu).' : ''), false, [['Durdur', () => { dur = true; }, '#e5e7eb']]);
      try {
        const x = await ilanOku(no);
        if (x) { s.i[no] = x; ust = 0; } else { s.h[no] = 'İlan açılmadı ya da yayından kalkmış'; ust++; }
      } catch (e) { if (e.message === 'engel') { not = KONTROL; hata = true; break; } s.h[no] = String(e.message).slice(0, 120); ust++; }
      if (ust >= 5) { for (let j = k; j > k - 5 && j >= 0; j--) delete s.h[is[j]]; not = 'Art arda 5 ilan okunamadı, çekim durdu. Biraz sonra yeniden deneyin.'; hata = true; break; }
      if (k % 5 === 4 || k === is.length - 1) yaz(s);
      if (k < is.length - 1) await bekle(ARA);
    }
    yaz(s);
    window.__sbpCekiyor = false;
    bitisCiz(not, hata);
  };
  if (s.n.some(n => !s.i[n] && !s.h[n])) await cek(); else bitisCiz('');
}`

export const cekimGovde = (site: string) =>
  `(${CEKIM_KOD.replace(/\n\s*/g, ' ')})(${JSON.stringify(CEKIM_ONEK)},${JSON.stringify(CEKIM_ISARET)},${JSON.stringify(CEKIM_DEPO)},${JSON.stringify(site)})`
