// "Режим одной рукой": a round handle pulls the whole screen down so the top is in thumb reach (like iOS Reachability).
const KEY = 'booru-one-hand';
export const oneHandEnabled = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };
export function setOneHand(on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ } }

export function initOneHand() {
  if (typeof document === 'undefined' || !oneHandEnabled() || document.getElementById('bf-reach')) return;
  const style = document.createElement('style');
  style.textContent = 'html.bf-reach #app{transform:translateY(42vh);transition:transform .25s ease;height:100vh;overflow:hidden}html:not(.bf-reach) #app{transition:transform .25s ease}html.bf-reach{background:#000}';
  document.head.appendChild(style);
  const btn = document.createElement('button');
  btn.id = 'bf-reach';
  btn.textContent = '⇕';
  btn.setAttribute('aria-label', 'Опустить экран');
  btn.style.cssText = 'position:fixed;left:8px;bottom:42%;z-index:9999;width:38px;height:38px;border-radius:50%;background:rgba(30,30,40,.85);color:#fff;border:1px solid rgba(255,255,255,.25);font-size:18px';
  btn.addEventListener('click', () => {
    document.documentElement.classList.toggle('bf-reach');
    btn.style.bottom = document.documentElement.classList.contains('bf-reach') ? 'calc(42% - 1px)' : '42%';
  });
  document.body.appendChild(btn);
}
