/* SPOT case study: "What we heard" (Jen, Nov 23). The quote motion from her pitch deck
   (CivicByDesign PitchDeck/quotes.js), brought onto the page in site branding.
   The SPOT viewfinder (four square-cap corner brackets and a dot that shrinks away as it
   locks) frames one vendor quote at a time. Only the framed quote shows. It holds, then the
   quote fades while the brackets glide in a straight line to the next one and resize to it,
   and the next quote comes into focus as they settle. Loops.
   Runs only while the tile is on screen and starts over from the first quote each time it
   comes back. Reduced motion: the first quote shows, no brackets. Layout in spot-quotes.css. */
(function () {
    var TUNE = {
        startDelay: 500,   // ms after the tile comes on screen before the brackets show
        holdMs: 3800,      // time each quote stays framed (includes the glide in)
        pad: 18,           // space between the quote text and the brackets
        ease: .085,        // share of the way per 60fps frame (calm glide)
        small: 54,         // bracket square size when they first appear
        arm: 22,           // longest a bracket arm gets
        dot: 6             // dot radius before it shrinks away
    };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var NS = 'http://www.w3.org/2000/svg';
    var SIGN = [[1, 1], [-1, 1], [1, -1], [-1, -1]];   // which way each corner's arms point

    function setup(tile) {
        var stage = tile.querySelector('.sq-stage');
        var qs = [].slice.call(tile.querySelectorAll('.sq-q'));
        if (!stage || !qs.length) return;

        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'sq-vf'); svg.setAttribute('aria-hidden', 'true');
        var corners = SIGN.map(function () { var p = document.createElementNS(NS, 'path'); svg.appendChild(p); return p; });
        var dot = document.createElementNS(NS, 'circle'); svg.appendChild(dot);
        stage.appendChild(svg);

        var S = { cur: null, to: null, q: null, t: 0, i: -1, last: 0, running: false, startAt: 0 };
        var HOLD = +tile.getAttribute('data-hold') || TUNE.holdMs;

        function size() {
            var r = stage.getBoundingClientRect();
            svg.setAttribute('viewBox', '0 0 ' + Math.round(r.width) + ' ' + Math.round(r.height));
        }

        // a tight box around the quote's text lines (a block's own box runs its full width)
        function rectOf(q) {
            var sr = stage.getBoundingClientRect();
            var L = 1e9, T = 1e9, R = -1e9, B = -1e9, range = document.createRange();
            var walk = document.createTreeWalker(q, NodeFilter.SHOW_TEXT), n;
            while ((n = walk.nextNode())) {
                if (!n.textContent.trim()) continue;
                range.selectNodeContents(n);
                [].forEach.call(range.getClientRects(), function (c) {
                    if (!c.width) return;
                    L = Math.min(L, c.left); T = Math.min(T, c.top); R = Math.max(R, c.right); B = Math.max(B, c.bottom);
                });
            }
            var b = R > L ? { left: L, top: T, width: R - L, height: B - T } : q.getBoundingClientRect();
            return {
                x: b.left - sr.left + b.width / 2, y: b.top - sr.top + b.height / 2,
                w: b.width + TUNE.pad * 2, h: b.height + TUNE.pad * 2, r: 0
            };
        }
        function next(now) {
            if (S.q) S.q.classList.remove('lit');
            S.i = (S.i + 1) % qs.length;
            S.q = qs[S.i]; S.to = rectOf(S.q); S.t = now;
        }
        function draw() {
            if (!S.cur) return;
            var c = S.cur, hw = c.w / 2, hh = c.h / 2;
            var pts = [[c.x - hw, c.y - hh], [c.x + hw, c.y - hh], [c.x - hw, c.y + hh], [c.x + hw, c.y + hh]];
            // arms stay short next to the box, so the corners never join into a full square (like the logo)
            var a = Math.min(TUNE.arm, Math.min(c.w, c.h) * .26);
            corners.forEach(function (p, j) {
                var sx = SIGN[j][0], sy = SIGN[j][1];
                p.setAttribute('d', 'M0,' + (sy * a).toFixed(1) + ' V0 H' + (sx * a).toFixed(1));
                p.setAttribute('transform', 'translate(' + pts[j][0].toFixed(1) + ',' + pts[j][1].toFixed(1) + ')');
            });
            dot.setAttribute('cx', c.x.toFixed(1)); dot.setAttribute('cy', c.y.toFixed(1));
            dot.setAttribute('r', Math.max(0, c.r).toFixed(2));
        }
        function frame(now) {
            if (!S.running) return;
            var dt = Math.min(100, now - (S.last || now)); S.last = now;
            if (now >= S.startAt) {
                if (!S.to) {                     // first quote: brackets appear small on it, then open up
                    next(now);
                    S.cur = { x: S.to.x, y: S.to.y, w: TUNE.small, h: TUNE.small, r: TUNE.dot };
                    svg.classList.add('go');
                } else if (now - S.t > HOLD) {
                    next(now);                   // old quote fades, brackets head straight for the new one
                }
                var k = 1 - Math.pow(1 - TUNE.ease, dt / 16.67), to = S.to;
                for (var key in to) S.cur[key] += (to[key] - S.cur[key]) * k;
                // comes into focus as the brackets settle (or after 1.1 s at the latest)
                if (!S.q.classList.contains('lit') &&
                    ((Math.abs(S.cur.x - to.x) < 12 && Math.abs(S.cur.y - to.y) < 12 && Math.abs(S.cur.w - to.w) < 18) || now - S.t > 1100))
                    S.q.classList.add('lit');
                draw();
            }
            requestAnimationFrame(frame);
        }
        function reset() {
            qs.forEach(function (q) { q.classList.remove('lit'); });
            S.i = -1; S.q = null; S.to = null; S.cur = null; svg.classList.remove('go');
        }
        function start() {
            if (S.running) return;
            reset(); size();
            S.running = true; S.last = 0; S.startAt = performance.now() + TUNE.startDelay;
            requestAnimationFrame(frame);
        }
        function stop() { S.running = false; reset(); }

        if (reduce) { tile.classList.add('is-still'); return; }

        window.addEventListener('resize', function () {
            if (!S.running) return;
            size();
            if (S.q) S.to = rectOf(S.q);   // re-aim at the framed quote's new box
        });

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es) {
                es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); });
            }, { threshold: .35 }).observe(tile);
        } else {
            start();
        }
    }

    function init() { [].forEach.call(document.querySelectorAll('[data-quotes]'), setup); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
