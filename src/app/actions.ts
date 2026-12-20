'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { CEREZ, kayitOku, oturumDegeri, sifreDogru, sifreKoy } from '@/lib/sifre'

const cerezYaz = async (deger: string) => (await cookies()).set(CEREZ, deger, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 90 })

// Basit deneme sınırı: aynı sunucu örneğinde art arda yanlış girişler yavaşlatılır.
let yanlis = 0

export async function girisYap(_: string | null, fd: FormData): Promise<string | null> {
  const sifre = String(fd.get('sifre') ?? '')
  const k = await kayitOku()
  if (!k) redirect('/')
  if (yanlis > 5) await new Promise(r => setTimeout(r, Math.min(yanlis * 400, 5000)))
  if (!sifreDogru(k, sifre)) { yanlis++; return 'Şifre yanlış.' }
  yanlis = 0
  await cerezYaz(oturumDegeri(k))
  redirect('/')
}

export async function sifreBelirle(_: string | null, fd: FormData): Promise<string | null> {
  if (await kayitOku()) return 'Şifre zaten belirlenmiş. Sayfayı yenileyip giriş yapın.'
  const s1 = String(fd.get('sifre') ?? ''), s2 = String(fd.get('sifre2') ?? '')
  if (s1.length < 8) return 'Şifre en az 8 karakter olmalı.'
  if (s1 !== s2) return 'İki şifre aynı değil.'
  await sifreKoy(s1)
  const k = await kayitOku()
  if (k) await cerezYaz(oturumDegeri(k))
  redirect('/')
}

export async function cikisYap(): Promise<void> {
  (await cookies()).delete(CEREZ)
  redirect('/')
}
