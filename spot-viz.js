// SPOT case study: the drawn graphics. Builds the dots, lines and code,
// and starts each one when it scrolls into view. Pairs with spot-viz.css.
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function seeded(a) {
        return function () {
            a |= 0; a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function once(el, cb, th) {
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); cb(); } });
        }, { threshold: th || 0.35 });
        io.observe(el);
    }

    // anything marked data-viz just gets .is-in when it arrives; CSS does the rest
    document.querySelectorAll('[data-viz]').forEach(function (el) {
        if (reduce) { el.classList.add('is-in'); return; }
        once(el, function () { el.classList.add('is-in'); });
    });

    // ---------------- results: 300+ dots down to our team ----------------
    document.querySelectorAll('[data-fn]').forEach(function (root) {
        var stageEl = root.querySelector('.fn-stage');
        var steps = [].slice.call(root.querySelectorAll('.fn-step'));
        var N = 300, KEEP = 51, OURS = 8;
        var rnd = seeded(11);
        var idx = [], i;
        for (i = 0; i < N; i++) idx.push(i);
        for (i = N - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
        var keep = idx.slice(0, KEEP).sort(function (a, b) { return a - b; });
        var rank = {};
        keep.forEach(function (d, k) { rank[d] = k; });

        var dots = [], frag = document.createDocumentFragment();
        for (i = 0; i < N; i++) {
            var s = document.createElement('span');
            s.className = 'fn-dot';
            s.style.transitionDelay = (rnd() * 0.3).toFixed(2) + 's';
            frag.appendChild(s);
            dots.push(s);
        }
        var us = document.createElement('span');
        us.className = 'fn-us';
        us.textContent = 'our team';
        frag.appendChild(us);
        stageEl.appendChild(frag);

        var cur = 0, timer = null;

        function teamOf(k) { return Math.min(12, Math.floor(k / 4)); }

        function place(stage) {
            var W = stageEl.clientWidth, H = stageEl.clientHeight;
            if (!W || !H) return;
            var narrow = W < 560;
            var px = W * 0.06, py = H * 0.12;
            var iw = W - 2 * px, ih = H - 2 * py;

            // stage 0 grid, also where the dropped dots shrink away
            var c0 = narrow ? 20 : 30, r0 = narrow ? 15 : 10;
            var cw = iw / c0, ch = ih / r0, s0 = Math.min(cw, ch) * 0.36;

            // stage 1 grid of finalists
            var c1 = narrow ? 9 : 17, r1 = Math.ceil(KEEP / c1);
            var cell1 = Math.min(iw / c1, ih / r1, narrow ? 34 : 46), s1 = cell1 * 0.36;
            var ox1 = (W - cell1 * c1) / 2, oy1 = (H - cell1 * r1) / 2;

            // stage 2-3 teams of four (one of three)
            var per = narrow ? 7 : 13, rowsC = Math.ceil(13 / per);
            var pitch = Math.min(iw / per, ih / (rowsC * 1.25), 84);
            var g = pitch * 0.25, s2 = pitch * 0.17;
            var teamPos = [];
            for (var tm = 0; tm < 13; tm++) {
                var r = Math.floor(tm / per), n = (r === rowsC - 1) ? 13 - per * r : per, col = tm - per * r;
                teamPos.push({
                    x: W / 2 + (col - (n - 1) / 2) * pitch,
                    y: H / 2 - pitch * 0.15 + (r - (rowsC - 1) / 2) * pitch * 1.2
                });
            }

            for (i = 0; i < N; i++) {
                var d = dots[i], x, y, sz, op = 1, cls = '';
                var x0 = px + cw * (i % c0 + 0.5), y0 = py + ch * (Math.floor(i / c0) + 0.5);
                var k = rank[i];
                if (stage === 0) { x = x0; y = y0; sz = s0; }
                else if (k === undefined) { x = x0; y = y0; sz = s0 * 0.2; op = 0; }
                else if (stage === 1) {
                    x = ox1 + cell1 * (k % c1 + 0.5); y = oy1 + cell1 * (Math.floor(k / c1) + 0.5); sz = s1; cls = 'is-in';
                } else {
                    var tmI = teamOf(k), m = k - tmI * 4, p = teamPos[tmI];
                    var mine = stage === 3 && tmI === OURS, gg = mine ? g * 1.3 : g;
                    x = p.x + ((m % 2) - 0.5) * gg;
                    y = p.y + (Math.floor(m / 2) - 0.5) * gg;
                    sz = mine ? s2 * 1.35 : s2;
                    cls = stage === 3 ? (mine ? 'is-us' : 'is-dim') : 'is-in';
                }
                d.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (sz / 20).toFixed(3) + ')';
                d.style.opacity = op;
                d.className = 'fn-dot' + (cls ? ' ' + cls : '');
            }
            var po = teamPos[OURS];
            us.style.left = po.x + 'px';
            us.style.top = (po.y + g * 0.65 + s2 + 14) + 'px';
            us.classList.toggle('is-on', stage === 3);
        }

        function set(stage) {
            cur = stage;
            place(stage);
            steps.forEach(function (b, n) {
                b.classList.toggle('is-cur', n === stage);
                b.classList.toggle('is-past', n < stage);
                b.setAttribute('aria-pressed', n === stage ? 'true' : 'false');
            });
        }
        function still(fn) {
            root.classList.add('no-anim');
            fn();
            void root.offsetWidth;
            requestAnimationFrame(function () { root.classList.remove('no-anim'); });
        }

        still(function () { set(reduce ? 3 : 0); });

        steps.forEach(function (b, n) {
            b.addEventListener('click', function () {
                if (timer) { clearInterval(timer); timer = null; }
                set(n);
            });
        });

        if (!reduce) {
            once(root, function () {
                set(0);
                timer = setInterval(function () {
                    if (cur >= 3) { clearInterval(timer); timer = null; return; }
                    set(cur + 1);
                }, 2000);
            }, 0.45);
        }

        if (window.ResizeObserver) {
            var lastW = 0;
            new ResizeObserver(function () {
                var w = stageEl.clientWidth;
                if (w === lastW) return;
                lastW = w;
                still(function () { place(cur); });
            }).observe(stageEl);
        }
    });

    // ---------------- problem: waffle of 100 dots ----------------
    document.querySelectorAll('[data-waffle]').forEach(function (tile) {
        var box = tile.querySelector('.waffle'), lit = +tile.dataset.waffle || 0, cells = [];
        for (var i = 0; i < 100; i++) {
            var c = document.createElement('i');
            c.style.setProperty('--d', (i * 0.016).toFixed(3) + 's');
            box.appendChild(c);
            cells.push(c);
        }
        var go = function () { cells.forEach(function (c, n) { if (n < lit) c.classList.add('is-on'); }); };
        if (reduce) go(); else once(tile, go, 0.4);
    });

    // ---------------- problem: tally of tickets, one line per 1,000 ----------------
    document.querySelectorAll('[data-tally]').forEach(function (tile) {
        var box = tile.querySelector('.tally'), n = +tile.dataset.tally || 0, bars = [];
        for (var i = 0; i < n; i++) {
            var b = document.createElement('i');
            if (i % 10 === 9) b.className = 'gap';
            b.style.setProperty('--d', (i * 0.014).toFixed(3) + 's');
            box.appendChild(b);
            bars.push(b);
        }
        var go = function () { bars.forEach(function (b) { b.classList.add('is-on'); }); };
        if (reduce) go(); else once(tile, go, 0.4);
    });

    // ---------------- problem: six agencies, one stop at a time ----------------
    document.querySelectorAll('[data-route]').forEach(function (tile) {
        var route = tile.querySelector('.route'), stops = +tile.dataset.route || 6, nodes = [];
        for (var i = 0; i < stops; i++) {
            var nd = document.createElement('span');
            nd.className = 'route-node';
            nd.style.setProperty('--x', (i / (stops - 1)).toFixed(4));
            route.insertBefore(nd, route.querySelector('.route-dot'));
            nodes.push(nd);
        }
        var at = 0, running = false, t = null;
        function show(k) {
            at = k;
            var p = (k / (stops - 1)).toFixed(4);
            route.style.setProperty('--p', p);
            nodes.forEach(function (nd, n) { nd.classList.toggle('is-hit', n <= k); });
        }
        function tick() {
            if (!running) return;
            if (at < stops - 1) { show(at + 1); t = setTimeout(tick, 850); return; }
            t = setTimeout(function () {
                if (!running) return;
                route.classList.add('no-anim');
                show(0);
                void route.offsetWidth;
                requestAnimationFrame(function () { route.classList.remove('no-anim'); t = setTimeout(tick, 600); });
            }, 1600);
        }
        show(0);
        if (reduce) { show(stops - 1); return; }
        new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (e.isIntersecting && !running) { running = true; t = setTimeout(tick, 500); }
                else if (!e.isIntersecting && running) { running = false; clearTimeout(t); }
            });
        }, { threshold: 0.4 }).observe(tile);
    });

    // ---------------- rollout: a QR code, drawn ----------------
    document.querySelectorAll('.lt-qr').forEach(function (box) {
        var n = 21, rnd = seeded(29), rects = [];
        function finder(x, y) {
            rects.push('<rect x="' + x + '" y="' + y + '" width="7" height="7"/>');
            rects.push('<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" class="q-bg"/>');
            rects.push('<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3"/>');
        }
        function inFinder(x, y) {
            return (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        }
        for (var y = 0; y < n; y++) {
            for (var x = 0; x < n; x++) {
                if (inFinder(x, y)) continue;
                if (rnd() < 0.48) rects.push('<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>');
            }
        }
        finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
        box.insertAdjacentHTML('afterbegin',
            '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">' +
            '<style>.q-bg{fill:var(--qbg,#fff)}</style>' + rects.join('') + '</svg>');
    });
})();

// ---------------- problem: the price gap as a little motion graphic (Jen, Nov 28) ----------------
// $200 sits alone, a line crosses it out, the left side greys, the black market label and
// number slide in from the right, then the caption types itself out with a blinking caret.
// Plays when the card is half in view; leaving the screen entirely resets it so it replays.
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // price gap (Jen, Nov 28): one block. $200 alone, struck, greyed, then $18K to $25K
    // slides in beside it and the caption erases the city line and types the vendor line.
    document.querySelectorAll('[data-pc]').forEach(function (root) {
        var tt = root.querySelector('.pc-tt'), ghost = root.querySelector('.pc-ghost');
        if (!tt || !ghost) return;
        var full = ghost.textContent, first = tt.textContent, timers = [], ran = false;
        function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
        function reset() {
            timers.forEach(clearTimeout); timers = []; ran = false;
            root.classList.remove('s1', 's2', 's3', 'erasing', 'typing', 'done');
            tt.textContent = first;
        }
        function type() {
            root.classList.remove('erasing');
            root.classList.add('typing');
            var n = 0;
            (function tick() {
                n++;
                tt.textContent = full.slice(0, n);
                if (n < full.length) at(full.charAt(n - 1) === ' ' ? 20 : 34, tick);
                else at(1100, function () { root.classList.add('done'); });
            })();
        }
        function erase() {
            root.classList.add('erasing');
            var n = first.length;
            (function tick() {
                n--;
                tt.textContent = first.slice(0, n);
                if (n > 0) at(14, tick);
                else at(220, type);
            })();
        }
        function play() {
            reset(); ran = true;
            at(500, function () { root.classList.add('s1'); });
            at(1000, function () { root.classList.add('s2'); });
            at(1250, function () { root.classList.add('s3'); });
            at(1900, erase);
        }
        if (reduce) {
            root.classList.add('s1', 's2', 's3', 'done');
            tt.textContent = full;
            return;
        }
        new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (e.isIntersecting && e.intersectionRatio >= 0.5 && !ran) play();
                else if (!e.isIntersecting) reset();
            });
        }, { threshold: [0, 0.5] }).observe(root);
    });
})();
