import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '+sahibindenPro · Excel\'den toplu ilan',
  description: 'Excel tablosundaki ilanları sahibinden\'e sırayla veren araç.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  )
}
