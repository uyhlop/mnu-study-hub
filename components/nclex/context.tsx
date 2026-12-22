import { createContext, useContext } from 'react'
import type { Bank, Item } from '@/lib/nclex/schema'
import type { Study, Mode } from '@/lib/nclex/state'
import type { Link } from '@/lib/nclex/bridge'
import type { Section } from './Navigation'

export interface Context {
  bank: Bank
  preview: boolean
  s: Study
  now: number
  links: Link[]
  save: (next: Study) => void
  launch: (items: Item[], mode?: Mode, minutes?: number, mixed?: boolean) => void
  adapt: (length: number, mode: Mode, minutes: number) => void
  go: (page: Section) => void
  message: (text: string) => void
  reset: () => void
}
export const Room = createContext<Context | null>(null)
export const useRoom = () => useContext(Room)!
export function Empty() {
  return <section className="panel stack">
    <h2>Clinical questions are in review</h2>
    <p>Practice opens after independent clinical and editorial review. You can study your own cards, plan your week or read the official test plan now.</p>
    <div className="row"><a className="action primary" href="#cards">Create a card</a><a className="action" href="#plan">Plan my week</a></div>
  </section>
}
export function download(text:string) {
  const url = URL.createObjectURL(new Blob([text],{type:'application/json'}))
  const a = document.createElement('a')
  a.href = url
  a.download = 'nclex-study.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url),1000)
}
