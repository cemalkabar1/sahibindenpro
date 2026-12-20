'use client'
import { useActionState } from 'react'
import { girisYap, sifreBelirle } from './actions'

export default function GirisFormu({ kurulum }: { kurulum: boolean }) {
  const [hata, gonder, bekliyor] = useActionState(kurulum ? sifreBelirle : girisYap, null)
  return (
    <main style={{ maxWidth: 380, paddingTop: 80 }}>
      <div className="logo" style={{ marginBottom: 4 }}>+sahibinden<b>Pro</b></div>
      <div className="alt" style={{ marginBottom: 18 }}>{kurulum ? 'İlk kullanım: siteye giriş şifresini belirleyin.' : 'Devam etmek için şifrenizi girin.'}</div>
      <form action={gonder} className="kart">
        <label className="alan"><span>Şifre</span><input type="password" name="sifre" autoComplete={kurulum ? 'new-password' : 'current-password'} required minLength={kurulum ? 8 : 1} autoFocus /></label>
        {kurulum && <label className="alan"><span>Şifre (tekrar)</span><input type="password" name="sifre2" autoComplete="new-password" required minLength={8} /></label>}
        {hata && <div style={{ color: 'var(--kirmizi)', fontSize: 13, marginBottom: 8 }}>{hata}</div>}
        <button type="submit" disabled={bekliyor}>{kurulum ? 'Şifreyi kaydet' : 'Giriş yap'}</button>
        {kurulum && <p className="not" style={{ marginTop: 10 }}>En az 8 karakter. Şifre kimseyle paylaşılmaz, sadece özeti saklanır.</p>}
      </form>
    </main>
  )
}
