import { cookies } from 'next/headers'
import { CEREZ, kayitOku, oturumGecerli } from '@/lib/sifre'
import GirisFormu from './GirisFormu'
import Uygulama from './Uygulama'

export const dynamic = 'force-dynamic'

export default async function Sayfa() {
  const k = await kayitOku()
  if (!k) return <GirisFormu kurulum />
  if (!(await oturumGecerli((await cookies()).get(CEREZ)?.value))) return <GirisFormu kurulum={false} />
  return <Uygulama />
}
