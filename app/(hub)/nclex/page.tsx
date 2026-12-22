import Loader from '@/components/nclex/Loader'
import { loadBank, parts } from '@/lib/nclex/bank'
import { isTestBuild, getPlayerBank } from '@/lib/hub/catalog'
import { mappings } from '@/lib/nclex/bridge'
import './study.css'

export const metadata = { title: 'NCLEX-RN practice' }

export default function Page() {
  const preview = isTestBuild()
  const links = mappings.flatMap(m => {
    const [course,exam] = m.exam.split('/')
    const data = getPlayerBank(course,exam,'exam')
    return data && typeof data.storageKey === 'string' ? [{ ...m, key:data.storageKey }] : []
  })
  return <Loader parts={parts} total={loadBank(preview).items.length} preview={preview} links={links} />
}
