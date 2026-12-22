import { bankPart, parts } from '@/lib/nclex/bank'
import { isTestBuild } from '@/lib/hub/catalog'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => Array.from({ length: parts },(_,i) => ({ part: i+'.json' }))
export async function GET(_: Request, { params }: { params: Promise<{ part: string }> }) {
  return Response.json(bankPart(isTestBuild(),parseInt((await params).part)))
}
