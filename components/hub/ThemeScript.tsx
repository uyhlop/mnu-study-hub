// Runs before paint in every layout. postbuild hashes it into the page CSP, so keep it a static string.
// Stores 'light' | 'dark' | 'system' under me3-theme (shared with the players). Unset means system.
const code = `(function(){var d=document.documentElement,K='me3-theme',m=window.matchMedia?matchMedia('(prefers-color-scheme: dark)'):null;function pref(){try{var t=localStorage.getItem(K);return t==='light'||t==='dark'?t:'system'}catch(e){return 'system'}}function apply(){var p=pref(),r=p==='system'?(m&&m.matches?'dark':'light'):p;d.setAttribute('data-theme',r);d.setAttribute('data-theme-pref',p);try{document.dispatchEvent(new CustomEvent('mnu-theme',{detail:{pref:p,theme:r}}))}catch(e){}}function set(p){try{localStorage.setItem(K,p==='light'||p==='dark'?p:'system')}catch(e){}apply()}apply();if(m){var f=function(){if(pref()==='system')apply()};m.addEventListener?m.addEventListener('change',f):m.addListener&&m.addListener(f)}window.addEventListener('storage',function(e){if(e.key===K)apply()});window.__mnuTheme={pref:pref,apply:apply,set:set}})()`

export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: code }} />
}
