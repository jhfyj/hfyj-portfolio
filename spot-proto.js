// SPOT prototype showcase (Jen, Nov 23). See spot-proto.css.
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- 1. angled close-up: turn in, tap the SPOT icon, the app opens ----------
    var show = document.querySelector('.spot-show');
    if (show) {
        var rig = show.querySelector('.ss-rig');
        // the fade lives on a plain wrapper, not on the 3D rig: opacity on the rig
        // flattens it and the phone's side edge vanished until the fade finished
        // (Jen, Nov 28). The wrapper also carries the perspective. See spot-proto.css.
        if (rig && !rig.parentNode.classList.contains('ss-stage')) {
            var stage = document.createElement('div');
            stage.className = 'ss-stage';
            rig.parentNode.insertBefore(stage, rig);
            stage.appendChild(rig);
            show.classList.add('has-stage');
        }
        // the phone's thickness: thin copies of the body outline stacked behind
        // the front, dark titanium with a lighter band just behind the glass
        // (Jen, Nov 28: replaces the flat .ss-edge strip). See spot-proto.css.
        var body = show.querySelector('.ip');
        if (body && !body.querySelector('.ss-slab')) {
            var N = 22, frag = document.createDocumentFragment();
            for (var i = N; i >= 1; i--) {
                var t = i / N, s = document.createElement('span');
                // light rim near the front, a soft highlight mid way, dark at the back
                var l = 17 + 22 * Math.exp(-Math.pow((t - 0.18) / 0.16, 2)) + 8 * Math.exp(-Math.pow((t - 0.62) / 0.12, 2));
                s.className = 'ss-slab' + (i === N ? ' back' : '');
                s.setAttribute('aria-hidden', 'true');
                s.style.setProperty('--t', t.toFixed(3));
                s.style.setProperty('--c', 'hsl(240 2% ' + l.toFixed(1) + '%)');
                frag.appendChild(s);
            }
            ['k1', 'k2', 'k3'].forEach(function (k) {
                var b = document.createElement('span');
                b.className = 'ss-key ' + k; b.setAttribute('aria-hidden', 'true');
                frag.appendChild(b);
            });
            body.insertBefore(frag, body.firstChild);
        }
        var timers = [];
        var clear = function () { timers.forEach(clearTimeout); timers = []; };
        var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
        // Loops while on screen like a video (Jen, Nov 28, 2nd pass): turn in, tap the icon,
        // the app opens and holds, then the whole thing restarts from the turn-in.
        // No swiping back out of the app: the stage fades out, snaps back to the start
        // with transitions off, and plays again.
        var running = false;
        var start = function () {
            show.classList.add('in');
            if (reduce) { show.classList.add('open'); return; }
            at(1500, function () { show.classList.add('tap'); });
            at(1780, function () { show.classList.remove('tap'); show.classList.add('open'); });
            at(1780 + 3600, function () { show.classList.add('out'); });
            at(1780 + 3600 + 500, function () {
                show.classList.add('snap');
                show.classList.remove('in', 'tap', 'open', 'out');
                void show.offsetWidth; // commit the reset with transitions off
                show.classList.remove('snap');
                at(60, start);
            });
        };
        var play = function () {
            if (running) return;
            running = true;
            clear();
            show.classList.remove('tap', 'open', 'out', 'snap');
            start();
        };
        var reset = function () { running = false; clear(); show.classList.remove('in', 'tap', 'open', 'out', 'snap'); };
        new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (e.isIntersecting) play();
                else if (e.intersectionRatio === 0) reset();
            });
        }, { threshold: [0, 0.45] }).observe(show);

        // the phone leans a little toward the pointer
        if (!reduce && window.matchMedia('(pointer: fine)').matches) {
            var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
            var step = function () {
                cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
                rig.style.setProperty('--ry', cx.toFixed(2) + 'deg');
                rig.style.setProperty('--rx', cy.toFixed(2) + 'deg');
                raf = (Math.abs(tx - cx) > 0.01 || Math.abs(ty - cy) > 0.01) ? requestAnimationFrame(step) : 0;
            };
            show.addEventListener('pointermove', function (e) {
                var r = show.getBoundingClientRect();
                tx = ((e.clientX - r.left) / r.width - 0.5) * 10;
                ty = -((e.clientY - r.top) / r.height - 0.5) * 6;
                if (!raf) raf = requestAnimationFrame(step);
            });
            show.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
        }
    }

    // ---------- 2. the prototype player ----------
    document.querySelectorAll('.proto').forEach(function (root) {
        var vids = [].slice.call(root.querySelectorAll('.pr-vids video'));
        var tabs = [].slice.call(root.querySelectorAll('.pr-tab'));
        var caps = [].slice.call(root.querySelectorAll('.pr-cap'));
        var screen = root.querySelector('.ip-screen');
        var hl = root.querySelector('.pr-hl'), bar = hl.querySelector('i');
        var pauseBtn = root.querySelector('.pr-pause');
        var cur = 0, visible = false, paused = reduce, raf = 0;

        if (reduce) root.classList.add('paused');

        var moveHl = function () {
            var t = tabs[cur];
            hl.style.width = t.offsetWidth + 'px';
            hl.style.transform = 'translateX(' + t.offsetLeft + 'px)';
        };
        var tick = function () {
            var v = vids[cur];
            var k = v.duration ? v.currentTime / v.duration : 0;
            bar.style.width = (k * 100).toFixed(2) + '%';
            raf = requestAnimationFrame(tick);
        };
        var run = function () {
            var v = vids[cur];
            if (visible && !paused) {
                var p = v.play();
                if (p && p.catch) p.catch(function () {});
            } else v.pause();
            if (!raf) raf = requestAnimationFrame(tick);
        };
        var go = function (i, fromUser) {
            vids[cur].pause();
            cur = (i + vids.length) % vids.length;
            vids.forEach(function (v, k) { v.classList.toggle('on', k === cur); });
            tabs.forEach(function (t, k) {
                t.setAttribute('aria-selected', k === cur ? 'true' : 'false');
                t.tabIndex = k === cur ? 0 : -1;
            });
            caps.forEach(function (c, k) { c.classList.toggle('on', k === cur); });
            screen.classList.toggle('dark', vids[cur].hasAttribute('data-dark'));
            moveHl();
            var tw = tabs[cur].parentNode;
            if (tw.scrollWidth > tw.clientWidth) tw.scrollTo({ left: tabs[cur].offsetLeft - 40, behavior: 'smooth' });
            vids[cur].currentTime = 0;
            if (fromUser && paused && !reduce) { paused = false; root.classList.remove('paused'); }
            run();
        };

        vids.forEach(function (v, k) {
            v.muted = true;
            v.addEventListener('ended', function () { if (k === cur) go(cur + 1); });
        });
        tabs.forEach(function (t, k) {
            t.addEventListener('click', function () { go(k, true); });
            t.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    go(cur + (e.key === 'ArrowRight' ? 1 : -1), true);
                    tabs[cur].focus();
                }
            });
        });
        pauseBtn.addEventListener('click', function () {
            paused = !paused;
            root.classList.toggle('paused', paused);
            pauseBtn.setAttribute('aria-label', paused ? 'Play' : 'Pause');
            run();
        });

        new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                visible = e.isIntersecting;
                if (visible) root.classList.add('in');
                run();
            });
        }, { threshold: 0.35 }).observe(root.querySelector('.proto-stage'));

        window.addEventListener('resize', moveHl);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveHl);
        go(0);
    });
})();
