import { handleUploadPresigned, type HandleUploadPresignedBody } from '@vercel/blob/client'
import { issueSignedToken } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { CEREZ, oturumGecerli } from '@/lib/sifre'

const TURLER = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif']
const EN_COK = 15 * 1024 * 1024

/** Fotoğrafların tarayıcıdan doğrudan depoya yüklenmesi için kısa süreli izin verir. Yalnız resim, en çok 15 MB. */
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadPresignedBody
  // Yükleme izni yalnız giriş yapmış kullanıcıya verilir; yükleme bitti bildirimi (Blob'dan gelen) imzayla doğrulanır.
  if (body.type === 'blob.generate-presigned-url' && !(await oturumGecerli((await cookies()).get(CEREZ)?.value))) return NextResponse.json({ error: 'Önce giriş yapın.' }, { status: 401 })
  try {
    const sonuc = await handleUploadPresigned({
      body, request,
      getSignedToken: async (pathname) => {
        if (!/^fotolar\//.test(pathname)) throw new Error('Geçersiz dosya yolu')
        const token = await issueSignedToken({ pathname, operations: ['put'], allowedContentTypes: TURLER, maximumSizeInBytes: EN_COK, validUntil: Date.now() + 10 * 60 * 1000 })
        return { token, urlOptions: { allowedContentTypes: TURLER, maximumSizeInBytes: EN_COK, addRandomSuffix: true } }
      },
    })
    return NextResponse.json(sonuc)
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }
}
