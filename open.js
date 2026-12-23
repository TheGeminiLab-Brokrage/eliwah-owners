/* opens the locked app with the code in the link (after the #), or with the code this phone already knows, or asks for it */
(function () {
  'use strict';
  var gate = document.getElementById('gate'), msg = document.getElementById('gmsg'), touch = matchMedia('(pointer:coarse)').matches, box = null;
  var mem = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var clean = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }, inLink = function () { var m = /[#&]k=([^&]+)/.exec(location.hash); return m ? clean(decodeURIComponent(m[1])) : ''; };

  /* Android and laptops install from a manifest. An iPhone without one keeps the whole link, code included, behind its icon */
  if (!/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) { var l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l); }

  /* what the app asks of its surroundings: how to save a file, and what to remember (language and appearance only) */
  function anchor(q) { var a = document.createElement('a'); a.href = URL.createObjectURL(q.data instanceof Blob ? q.data : new Blob([q.data])); a.download = q.filename; document.body.appendChild(a); a.click(); a.remove(); return { status: 'saved' }; }
  window.claude = {
    use: function () { return Promise.resolve({ save: function (q) { var b = q.data instanceof Blob ? q.data : new Blob([q.data], { type: /\.ics$/.test(q.filename) ? 'text/calendar' : '' }), f = null; try { f = new File([b], q.filename, { type: b.type || 'application/octet-stream' }); } catch (e) {} if (touch && f && navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f] }).then(function () { return { status: 'saved' }; }, function (e) { if (e && e.name === 'AbortError') throw { code: 'declined' }; return anchor(q); }); return Promise.resolve(anchor(q)); } }); },
    hot: { snapshot: function (f) { var s = f(); mem.set('eli-look', JSON.stringify({ lang: s.lang, look: s.look })); }, ready: function (go) { var s = {}; try { s = JSON.parse(mem.get('eli-look') || '{}'); } catch (e) {} go(s); } }
  };

  function unlock(code) {
    var S = crypto.subtle; if (!S) return Promise.reject(new Error('old'));
    return (box ? Promise.resolve(box) : fetch('app.bin', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('net'); return r.arrayBuffer(); })).then(function (b) { box = b; return S.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']); })
      .then(function (k) { return S.deriveKey({ name: 'PBKDF2', salt: box.slice(0, 16), iterations: 250000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); })
      .then(function (k) { return S.decrypt({ name: 'AES-GCM', iv: box.slice(16, 28) }, k, box.slice(28)); }).then(function (t) { return JSON.parse(new TextDecoder().decode(t)); });
  }
  function start(list, code) {
    document.documentElement.classList.add('in'); mem.set('eli-k', code); if (inLink() !== code) { try { history.replaceState(null, '', '#k=' + code); } catch (e) {} }
    list.forEach(function (f) { if (/\.css$/.test(f[0])) { var y = document.createElement('style'); y.textContent = f[1]; document.head.insertBefore(y, document.head.querySelector('style')); return; } var s = document.createElement('script'); s.textContent = f[1] + '\n//# sourceURL=' + f[0]; document.body.appendChild(s); });
    /* on a real phone the phone's own icon has just opened the app: the drawn Home Screen is skipped */
    if (innerWidth < 760) { window.ELI_APP.PH.open(); setTimeout(function () { gate.classList.add('off'); }, 700); } else gate.classList.add('off');
    setTimeout(function () { gate.remove(); }, 1300);
  }
  function ask(t) { gate.classList.add('ask'); msg.innerHTML = t || ''; }
  function go(code, typed) { return unlock(code).then(function (l) { start(l, code); }, function (e) { var net = e && (e.message === 'net' || e.name === 'TypeError'); ask(net ? 'No connection. Please try again.<br><span lang="ar">لا يوجد اتصال بالإنترنت. حاول مرة أخرى.</span>' : e && e.message === 'old' ? 'Please open this link in Safari or Chrome.' : typed ? 'This code is not correct.<br><span lang="ar">الرمز غير صحيح.</span>' : ''); }); }
  document.getElementById('gform').addEventListener('submit', function (e) { e.preventDefault(); msg.innerHTML = ''; var v = clean(document.getElementById('gin0').value); if (v) go(v, true); });
  var k = inLink() || clean(mem.get('eli-k')); if (k) go(k); else ask();
})();
