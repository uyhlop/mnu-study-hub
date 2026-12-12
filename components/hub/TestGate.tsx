import { createHash } from 'node:crypto'
import { isTestBuild } from '@/lib/hub/catalog'

// Private test builds only. Every test build gets noindex. The passcode screen is a fallback for hosts
// without real access control: it is off when TEST_GATE=off (the host's login protects the site, for
// example Cloudflare Access). With it on, TEST_PASSCODE is read at build time and only a salted SHA-256
// reaches the page. It keeps casual visitors out; it is not server-side access control.
// Fixed salt so every page (built in separate workers) shares one hash and one unlock.
const salt = 'mnu-hub-test-gate-v1'
let hash: string | null = null
const gateOn = () => isTestBuild() && process.env.TEST_GATE !== 'off'

function passHash() {
  if (hash) return hash
  const pass = process.env.TEST_PASSCODE ?? ''
  if (pass.length < 8) throw new Error('Test builds need TEST_PASSCODE with at least 8 characters.')
  hash = createHash('sha256').update(salt + pass).digest('hex')
  return hash
}

const css = `html[data-locked] body>*:not(#test-gate){display:none!important}
#test-gate{display:none}
html[data-locked] #test-gate{display:grid;place-items:center;min-height:100vh;padding:24px;box-sizing:border-box;font-family:Inter,system-ui,sans-serif}
#test-gate form{max-width:360px;width:100%;display:grid;gap:12px;background:#fff;color:#18233d;border:1px solid #dce1ed;border-radius:20px;padding:24px;box-shadow:0 10px 30px rgba(24,35,61,.08)}
#test-gate h1{font-size:1.3rem;margin:0}#test-gate p{margin:0;color:#59667c}
#test-gate input{min-height:44px;border-radius:999px;border:1px solid #dce1ed;padding:0 16px;font-size:1rem}
#test-gate button{min-height:44px;border-radius:999px;border:0;background:#4f46e5;color:#fff;font-weight:650;font-size:1rem;cursor:pointer}
#test-gate [role=alert]{color:#b42318;min-height:1.2em}`

export function TestGateHead() {
  if (!isTestBuild()) return null
  if (!gateOn()) return <meta name="robots" content="noindex, nofollow, noarchive" />
  const h = passHash()
  const code = `(function(){var H=${JSON.stringify(h)},K='mnu-test-unlock',d=document.documentElement;try{if(localStorage.getItem(K)===H)return}catch(e){}d.setAttribute('data-locked','');document.addEventListener('submit',function(e){var f=e.target;if(!f||f.id!=='test-gate-form')return;e.preventDefault();var v=f.elements.code.value;crypto.subtle.digest('SHA-256',new TextEncoder().encode(${JSON.stringify(salt)}+v)).then(function(b){var x=Array.from(new Uint8Array(b)).map(function(n){return n.toString(16).padStart(2,'0')}).join('');if(x===H){try{localStorage.setItem(K,H)}catch(e){}d.removeAttribute('data-locked')}else{f.querySelector('[role=alert]').textContent='That passcode did not match.'}})})})()`
  return (
    <>
      <meta name="robots" content="noindex, nofollow, noarchive" />
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <script dangerouslySetInnerHTML={{ __html: code }} />
    </>
  )
}

export function TestGateBody() {
  if (!gateOn()) return null
  return (
    <div id="test-gate">
      <form id="test-gate-form" autoComplete="off">
        <h1>Private test build</h1>
        <p>Enter the passcode to open the study hub.</p>
        <input name="code" type="password" aria-label="Passcode" required />
        <button type="submit">Open</button>
        <p role="alert" aria-live="polite" />
      </form>
    </div>
  )
}
