export const calculatorKeys = ['C','back','sign','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','='] as const
export type CalculatorKey = typeof calculatorKeys[number]
type Op = '+'|'-'|'*'|'/'
export interface Calculator { shown: string, held: number|null, op: Op|null, replace: boolean }
export const cleared: Calculator = { shown:'0', held:null, op:null, replace:true }

function compute(a: number, op: Op, b: number) {
  const n = op==='+' ? a+b : op==='-' ? a-b : op==='*' ? a*b : a/b
  // Hides binary rounding such as 0.1 + 0.2 without rounding a dose.
  return Number.isFinite(n) ? String(Number(n.toPrecision(12))) : 'Error'
}
/** Works left to right like a basic on-screen calculator. It has no order of operations. */
export function press(s: Calculator, k: CalculatorKey): Calculator {
  if (k==='C') return cleared
  if (s.shown==='Error') return /\d/.test(k) ? press(cleared,k) : s
  if (/\d/.test(k)) {
    if (s.replace) return { ...s, shown:k, replace:false }
    if (s.shown.replace(/\D/g,'').length>=12) return s
    return { ...s, shown:s.shown==='0' ? k : s.shown==='-0' ? '-'+k : s.shown+k }
  }
  if (k==='.') return s.replace ? { ...s, shown:'0.', replace:false } : s.shown.includes('.') ? s : { ...s, shown:s.shown+'.' }
  if (k==='sign') return { ...s, shown:s.shown.startsWith('-') ? s.shown.slice(1) : Number(s.shown) ? '-'+s.shown : s.shown }
  if (k==='back') {
    if (s.replace) return s
    const rest = s.shown.slice(0,-1)
    return { ...s, shown:rest && rest!=='-' ? rest : '0' }
  }
  const ready = s.op!==null && s.held!==null && !s.replace
  const shown = ready ? compute(s.held!,s.op!,Number(s.shown)) : String(Number(s.shown))
  if (shown==='Error') return { ...cleared, shown }
  return k==='=' ? { shown, held:null, op:null, replace:true } : { shown, held:Number(shown), op:k as Op, replace:true }
}
export function fromKeyboard(key: string): CalculatorKey | null {
  const named: Record<string,CalculatorKey> = { Backspace:'back', Delete:'C', x:'*' }
  return named[key] ?? ((calculatorKeys as readonly string[]).includes(key) && key.length===1 && key!=='C' ? key as CalculatorKey : null)
}
