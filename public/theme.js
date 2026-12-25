/* Runs before the page is drawn, so a dark screen never flashes white. The choice is Auto (the device's own), Light or Dark. */
(function () {
  var wide = matchMedia('(prefers-color-scheme: dark)'), read = function () { try { return localStorage.getItem('collego-look') || 'auto'; } catch (e) { return 'auto'; } };
  var set = function () { var look = read(); look = look === 'auto' ? (wide.matches ? 'dark' : 'light') : look; document.documentElement.dataset.theme = look; var bar = document.querySelector('meta[name=theme-color]'); if (bar) bar.content = look === 'dark' ? '#141414' : '#aeea00'; };
  set(); wide.addEventListener('change', set); addEventListener('storage', set);
  addEventListener('DOMContentLoaded', function () {
    var pick = document.getElementById('look'); if (!pick) return; pick.value = read();
    pick.onchange = function () { try { if (pick.value === 'auto') localStorage.removeItem('collego-look'); else localStorage.setItem('collego-look', pick.value); set(); } catch (e) { document.documentElement.dataset.theme = pick.value === 'dark' ? 'dark' : 'light'; } };
  });
}());
// The browser sometimes skips its fade between two pages. That's fine, so don't let it count as an error.
for (const when of ['pageswap', 'pagereveal']) addEventListener(when, (e) => { const v = e.viewTransition; if (v) for (const k of ['ready', 'finished', 'updateCallbackDone']) v[k]?.catch(() => {}); });
// A link like #colleges opens a page the code has to put up. Keep the front page from flashing by first, but never for long.
if (/^#(?!marks\b)./.test(location.hash)) { document.documentElement.dataset.wait = ''; setTimeout(() => { delete document.documentElement.dataset.wait; }, 8000); }
