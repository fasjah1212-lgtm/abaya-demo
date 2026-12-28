/* رُدن: interactive sections. Pure DOM, no shop logic. */
export function initLooks(root) {
  const looks = [...root.querySelectorAll('.rd-look')], tabs = [...root.querySelectorAll('.rd-rail button')]; let cur = 0;
  const show = (n, focus) => {
    n = (n + looks.length) % looks.length; const dir = n > cur ? 1 : -1;
    looks.forEach((l, i) => { l.classList.toggle('on', i === n); l.inert = i !== n; l.style.setProperty('--dir', i === n ? 0 : (i < n ? -1 : 1)) });
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1 });
    const { tint, deep } = looks[n].dataset; document.documentElement.style.setProperty('--look', tint); root.style.setProperty('--deep', deep);
    cur = n; if (focus) tabs[n].focus({ preventScroll: true });
    const rail = tabs[n].parentElement; rail.scrollTo?.({ left: tabs[n].offsetLeft - rail.clientWidth / 2 + tabs[n].clientWidth / 2, behavior: 'smooth' });
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  root.addEventListener('keydown', e => { if (!e.target.closest('.rd-rail')) return; const s = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (s) { e.preventDefault(); show(cur + s, true) } });
  let x0 = null; root.addEventListener('pointerdown', e => { x0 = e.target.closest('.rd-rail,a') ? null : e.clientX }); root.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 45) show(cur + (d > 0 ? 1 : -1)); x0 = null });
  show(0);
}
export const initRudn = (root = document) => root.querySelectorAll('.rd-looks').forEach(initLooks);
