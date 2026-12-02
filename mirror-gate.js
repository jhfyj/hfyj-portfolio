/* The Mirror Physics lock (Jen, Dec 2).
   ---------------------------------------------------------------------------
   The page ships with the case study encrypted (#sealed) and its images and
   clips encrypted in assets/mirror/*.bin. Nothing readable is on the server or
   in the public repo: the password is turned into an AES key right here, and a
   wrong password simply fails to decrypt. tools/seal-mirror.mjs does the other
   half.

   After a correct password the page swaps the lock card for the case study,
   decrypts the pictures (clips only when they come near the screen), and then
   loads case.js so the steps column and the rise-ins work like every other
   case page. The password is kept for the tab session only, so a refresh or a
   trip to another project and back does not ask again. */
(function () {
    'use strict';

    var SESSION_KEY = 'mirror-pass';
    var gate = document.getElementById('gate');
    var sealedEl = document.getElementById('sealed');
    if (!gate || !sealedEl) return;

    var sealed;
    try { sealed = JSON.parse(sealedEl.textContent); } catch (err) { sealed = {}; }

    var form = document.getElementById('gate-form');
    var input = document.getElementById('gate-pass');
    var msg = document.getElementById('gate-msg');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var subtle = window.crypto && window.crypto.subtle;
    var key = null;

    var TYPES = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm' };
    function typeOf(name) { return TYPES[(name.split('.').pop() || '').toLowerCase()] || 'application/octet-stream'; }

    function bytes(b64) {
        var bin = atob(b64), out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }

    function derive(pass) {
        return subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
            .then(function (base) {
                return subtle.deriveKey(
                    { name: 'PBKDF2', salt: bytes(sealed.s), iterations: sealed.i, hash: 'SHA-256' },
                    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
            });
    }

    function unseal(pass) {
        return derive(pass).then(function (k) {
            return subtle.decrypt({ name: 'AES-GCM', iv: bytes(sealed.iv) }, k, bytes(sealed.d))
                .then(function (buf) { key = k; return new TextDecoder().decode(buf); });
        });
    }

    // One encrypted file: 12 bytes of IV, then the ciphertext.
    function media(name) {
        return fetch('assets/mirror/' + name + '.bin')
            .then(function (r) { if (!r.ok) throw new Error(name); return r.arrayBuffer(); })
            .then(function (ab) {
                return subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(ab, 0, 12) }, key, new Uint8Array(ab, 12));
            })
            .then(function (plain) { return URL.createObjectURL(new Blob([plain], { type: typeOf(name) })); });
    }

    function hydrate(root) {
        var imgs = root.querySelectorAll('img[data-seal]');
        for (var i = 0; i < imgs.length; i++) {
            (function (img) {
                media(img.getAttribute('data-seal')).then(function (url) { img.src = url; }, function () { img.removeAttribute('data-skel'); });
            })(imgs[i]);
        }

        var vids = Array.prototype.slice.call(root.querySelectorAll('video[data-seal]'));
        var load = function (v) {
            if (v.hasAttribute('data-loading')) return;
            v.setAttribute('data-loading', '');
            var poster = v.getAttribute('data-poster');
            if (poster) media(poster).then(function (url) { if (!v.src) v.poster = url; }, function () {});
            media(v.getAttribute('data-seal')).then(function (url) {
                v.src = url;
                if (v.autoplay && !reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
            }, function () {});
        };
        if (reduce) vids.forEach(function (v) { v.autoplay = false; v.controls = true; });
        if ('IntersectionObserver' in window) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } });
            }, { rootMargin: '800px 0px' });
            vids.forEach(function (v) { io.observe(v); });
        } else {
            vids.forEach(load);
        }
    }

    function loadScript(src) {
        return new Promise(function (resolve) {
            var s = document.createElement('script');
            s.src = src;
            s.onload = s.onerror = resolve;
            document.body.appendChild(s);
        });
    }

    function open(html, animate) {
        var tpl = document.createElement('template');
        tpl.innerHTML = html;
        var swap = function () {
            var main = tpl.content.querySelector('main');
            gate.replaceWith(tpl.content);
            document.documentElement.classList.add('mp-open');
            if (main && animate && !reduce) main.classList.add('mp-enter');
            window.scrollTo(0, 0);
            hydrate(document);
            loadScript('case.js');
            loadScript('mirror-anim.js');
        };
        if (animate && !reduce) {
            gate.classList.add('is-opening');
            setTimeout(swap, 650);
        } else {
            swap();
        }
    }

    function fail(text) {
        msg.textContent = text;
        gate.classList.remove('is-wrong');
        void gate.offsetWidth; // restart the shake
        gate.classList.add('is-wrong');
        input.select();
    }

    if (!subtle || !sealed.d) {
        msg.textContent = !subtle ? 'This browser can\u2019t open locked pages. Try another one?' : '';
        if (form) form.hidden = !subtle ? true : form.hidden;
        return;
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var pass = input.value;
        if (!pass) { fail('Type the password first.'); return; }
        gate.classList.add('is-busy');
        msg.textContent = '';
        unseal(pass).then(function (html) {
            try { sessionStorage.setItem(SESSION_KEY, pass); } catch (err) {}
            open(html, true);
        }, function () {
            gate.classList.remove('is-busy');
            fail('That\u2019s not it. Try again?');
        });
    });

    gate.addEventListener('animationend', function () { gate.classList.remove('is-wrong'); });

    // Already unlocked in this tab: open straight away, no lock animation.
    var saved = null;
    try { saved = sessionStorage.getItem(SESSION_KEY); } catch (err) {}
    if (saved) {
        gate.classList.add('is-busy');
        unseal(saved).then(function (html) { open(html, false); }, function () {
            gate.classList.remove('is-busy');
            try { sessionStorage.removeItem(SESSION_KEY); } catch (err) {}
        });
    } else if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        input.focus({ preventScroll: true });
    }
})();
