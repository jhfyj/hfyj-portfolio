// SPOT Solution gallery (Jen, Nov 28). See spot-gallery.css.
(function () {
    'use strict';
    var root = document.querySelector('[data-sg]');
    if (!root) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // every phone gets the same status bar, island and side buttons as the rest of the page
    var STATUS = '<div class="ip-status" aria-hidden="true"><span>9:41</span><span class="si">' +
        '<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>' +
        '<svg viewBox="0 0 16 12"><path d="M8 2.2c2.4 0 4.6.9 6.2 2.5l1.3-1.3C13.5 1.4 10.9.3 8 .3S2.5 1.4.5 3.4l1.3 1.3C3.4 3.1 5.6 2.2 8 2.2zm0 3.7c1.4 0 2.7.5 3.6 1.4l1.3-1.3C11.7 4.8 9.9 4 8 4S4.3 4.8 3.1 6l1.3 1.3c.9-.9 2.2-1.4 3.6-1.4zm0 3.6c.5 0 .9.2 1.2.5L8 11.2 6.8 10c.3-.3.7-.5 1.2-.5z" fill="currentColor"/></svg>' +
        '<svg viewBox="0 0 27 12"><rect x=".5" y=".5" width="23" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="8" rx="2" fill="currentColor"/><path d="M25 4v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".45"/></svg>' +
        '</span></div><span class="ip-island" aria-hidden="true"></span>';
    root.querySelectorAll('.ip').forEach(function (ip) {
        var screen = ip.querySelector('.ip-screen');
        if (screen && !screen.querySelector('.ip-status')) screen.insertAdjacentHTML('beforeend', STATUS);
        if (!ip.querySelector('.ip-btn')) {
            ip.insertAdjacentHTML('afterbegin', '<span class="ip-btn l1"></span><span class="ip-btn l2"></span><span class="ip-btn l3"></span><span class="ip-btn r1"></span>');
        }
    });

    var items = [].slice.call(root.querySelectorAll('.sg-item'));
    var vids = [].slice.call(root.querySelectorAll('video'));

    // reveal each tile once, when it comes on screen
    if (reduce || !('IntersectionObserver' in window)) {
        items.forEach(function (it) { it.classList.add('in'); });
    } else {
        var rev = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); }
            });
        }, { threshold: 0.2 });
        items.forEach(function (it) { rev.observe(it); });
    }

    // videos only play while they are on screen; reduced motion keeps the poster frame
    if (!reduce && 'IntersectionObserver' in window) {
        var play = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                var v = e.target;
                if (e.isIntersecting) {
                    if (v.preload === 'none') v.preload = 'auto';
                    var p = v.play();
                    if (p && p.catch) p.catch(function () {});
                } else v.pause();
            });
        }, { threshold: 0.4 });
        vids.forEach(function (v) { play.observe(v); });
    }

    // the status bar follows the screen under it: white over a dark frame (the camera in Check),
    // black over a light one. A tiny sample of the top strip of the clip, a few times a second.
    var cv = document.createElement('canvas'); cv.width = 8; cv.height = 2;
    var cx = cv.getContext('2d', { willReadFrequently: true });
    var tone = function (v) {
        if (!cx || v.readyState < 2) return;
        try {
            cx.drawImage(v, 0, v.videoHeight * .02, v.videoWidth, v.videoHeight * .05, 0, 0, 8, 2);
            var d = cx.getImageData(0, 0, 8, 2).data, sum = 0;
            for (var i = 0; i < d.length; i += 4) sum += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
            var ip = v.closest('.ip');
            if (ip) ip.toggleAttribute('data-dark', sum / (d.length / 4) < 110);
        } catch (err) {}
    };
    setInterval(function () { vids.forEach(function (v) { if (!v.paused) tone(v); }); }, 250);
    vids.forEach(function (v) { v.addEventListener('loadeddata', function () { tone(v); }); });

    // the hello globe above the language list (Jen, Nov 29), the same sphere as the app's language picker:
    // the eight hellos sit at spots on a sphere that turns slowly. No sphere is drawn; depth is only
    // size, opacity and blur, so front words are sharp and dark and back words small, faint and soft.
    var hello = root.querySelector('.sg-hello');
    if (hello) {
        var HELLO = [['Hello', 'en', 1], ['Hola', 'es', 1], ['\u4f60\u597d', 'zh', 0], ['\u09b9\u09cd\u09af\u09be\u09b2\u09cb', 'bn', 0],
            ['\u0645\u0631\u062d\u0628\u0627', 'ar', 0], ['Na nga def', 'wo', 1], ['Bonjour', 'fr', 1], ['Xin ch\u00e0o', 'vi', 1]];
        var LAT = [18, -22, 30, -10, 24, -30, 8, -18];
        hello.innerHTML = HELLO.map(function (h) {
            return '<span lang="' + h[1] + '"' + (h[1] === 'ar' ? ' dir="rtl"' : '') + (h[2] ? ' class="lat"' : '') + '>' + h[0] + '</span>';
        }).join('');
        var sp = [].slice.call(hello.children), rad = Math.PI / 180, yaw = 0, pitch = -14, last = 0, raf = 0;
        var pts = HELLO.map(function (h, i) { return { lon: i * 360 / HELLO.length, lat: LAT[i] }; });
        var draw = function () {
            var W = hello.clientWidth, H = hello.clientHeight;
            if (!W) return;
            var cx0 = W / 2, cy0 = H / 2, RX = W * .36, RY = H * .44, p = pitch * rad;
            pts.forEach(function (q, i) {
                var la = q.lat * rad, lo = (q.lon + yaw) * rad;
                var x = Math.cos(la) * Math.sin(lo), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(lo);
                var y = y0 * Math.cos(p) - z0 * Math.sin(p), z = y0 * Math.sin(p) + z0 * Math.cos(p);
                var d = (z + 1) / 2; // 0 back, 1 front
                var sc = .55 + .6 * d * d, op = .08 + .82 * Math.pow(d, 1.6), bl = (1 - d) * (1 - d) * 4.5, s = sp[i];
                s.style.opacity = op.toFixed(3);
                s.style.filter = bl > .15 ? 'blur(' + bl.toFixed(2) + 'px)' : 'none';
                s.style.zIndex = Math.round(d * 100);
                s.style.transform = 'translate(' + (cx0 + RX * x).toFixed(1) + 'px,' + (cy0 - RY * y).toFixed(1) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
            });
        };
        // Language list motion (Jen, Nov 29): a finger taps between the languages on a loop. Each tap selects
        // that row, and the globe turns that language's hello to the front, like picking it in the app.
        // Between taps the globe rests; with no list or reduced motion it just spins as before.
        var list = root.querySelector('.sg-langlist'), tapEl = root.querySelector('.sg-tap');
        var rows = list ? [].slice.call(list.querySelectorAll('.ll-row')) : [];
        var target = null, spin = !rows.length;
        var focus = function (i) {
            // shortest turn that brings hello i to the front (lon + yaw = 0)
            var want = -pts[i].lon, d = ((want - yaw) % 360 + 540) % 360 - 180;
            target = yaw + d;
            sp.forEach(function (s, k) { s.classList.toggle('on', k === i); });
        };
        var tick = function (t) {
            var dt = last ? Math.min(t - last, 64) : 0;
            last = t;
            if (target !== null) yaw += (target - yaw) * (1 - Math.pow(.004, dt / 1000)); // eased turn, settles in about 1s
            else if (spin) yaw += dt * .012; // about one turn every 30s, like the app
            draw();
            raf = requestAnimationFrame(tick);
        };
        draw();
        window.addEventListener('resize', draw);

        var tile = list && list.closest('.sg-tile'), seq = 0, step = 0, timers = [], running = false;
        var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
        var select = function (i) {
            rows.forEach(function (r, k) { r.classList.toggle('sel', k === i); });
            focus(i);
        };
        // where the finger lands on a row, in tile pixels (a little different each row so it feels hand-made)
        var spot = function (i) {
            var tr = tile.getBoundingClientRect(), rr = rows[i].getBoundingClientRect();
            var fx = [.34, .3, .26, .3][i];
            return { x: rr.left - tr.left + rr.width * fx, y: rr.top - tr.top + rr.height * .56 };
        };
        var place = function (pt, ms, scale, op) {
            tapEl.style.transition = 'transform ' + ms + 'ms cubic-bezier(.45,0,.2,1), opacity .35s ease';
            tapEl.style.transform = 'translate(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px) scale(' + scale + ')';
            if (op !== undefined) tapEl.style.opacity = op;
        };
        var tapNext = function () {
            if (!running) return;
            var i = step % rows.length, pt = spot(i), first = step === 0;
            if (first) { place({ x: pt.x + 30, y: pt.y + 46 }, 0, 1, 0); void tapEl.offsetWidth; }
            place(pt, first ? 700 : 620, 1, 1); // glide over
            later(function () { place(pt, 120, .82); }, first ? 760 : 680); // press
            later(function () {
                select(i);
                tapEl.classList.remove('ping'); void tapEl.offsetWidth; tapEl.classList.add('ping');
                place(pt, 220, 1); // lift
            }, first ? 880 : 800);
            step++;
            later(tapNext, first ? 2600 : 2500); // hold on the pick, then the next one; after বাংলা it loops to English
        };
        var start = function () {
            if (running || !tapEl || !rows.length) return;
            running = true; step = 0; target = null;
            rows.forEach(function (r) { r.classList.remove('sel'); });
            sp.forEach(function (s) { s.classList.remove('on'); });
            later(tapNext, 1500); // after the list card has floated in
        };
        var stop = function () {
            running = false;
            timers.forEach(clearTimeout); timers = [];
            if (tapEl) { tapEl.style.transition = 'opacity .2s ease'; tapEl.style.opacity = 0; }
        };

        if (reduce) {
            if (rows.length) select(0);
            yaw = target === null ? yaw : target; draw();
        } else if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) {
                es.forEach(function (e) {
                    if (e.isIntersecting && !raf) { last = 0; raf = requestAnimationFrame(tick); }
                    else if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
                });
            }).observe(hello);
            if (tile) {
                new IntersectionObserver(function (es) {
                    es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); });
                }, { threshold: .45 }).observe(tile);
            }
        }
    }})();
