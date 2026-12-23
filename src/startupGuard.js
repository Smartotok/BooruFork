// If the app does not appear (blank screen), show what went wrong and a restart button.
const errors = [];
const note = e => { try { errors.push(String((e && (e.reason && (e.reason.stack || e.reason.message || e.reason))) || (e && (e.message || e.error && e.error.message)) || e).slice(0, 300)); } catch { /* ignore */ } };

export function startGuard() {
  window.addEventListener('error', note);
  window.addEventListener('unhandledrejection', note);
  setTimeout(() => {
    const app = document.getElementById('app');
    if (app && app.children.length) return;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;color:#eee;padding:24px;font:14px sans-serif;overflow:auto';
    box.innerHTML = '<h2>Boorufork не запустился</h2><p>Нажмите «Перезапустить». Если повторится, покажите разработчику текст ниже.</p>';
    const pre = document.createElement('pre');
    pre.style.cssText = 'white-space:pre-wrap;font-size:12px;color:#fca5a5';
    pre.textContent = errors.slice(-3).join('\n---\n') || 'Ошибок не перехвачено.';
    const btn = document.createElement('button');
    btn.textContent = 'Перезапустить';
    btn.style.cssText = 'margin:12px 0;padding:10px 18px;border-radius:8px;background:#db2777;color:#fff;border:0';
    btn.onclick = () => location.reload();
    box.append(btn, pre);
    document.body.appendChild(box);
  }, 7000);
}
