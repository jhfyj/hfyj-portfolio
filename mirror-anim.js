/* Mirror Physics: pen ink that draws itself (Jen, Dec 2).
   Same motion as slide 145 in the portfolio slideshow: each ring is traced as one
   pen stroke, each note types out, one at a time in reading order. Starts when the
   figure is half on screen and replays after it has left the screen completely.
   The ink is plain SVG inside the locked page, so if this script never runs the
   finished critique still shows. mirror-gate.js loads this after unlocking. */
(function () {
    var LEAD_IN_MS = 300;  // a beat after the plate is on screen
    var RING_MS = 650;     // one pen stroke
    var CHAR_MS = 18;      // typing rate
    var GAP_MS = 90;       // pause between one annotation and the next

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function setup(fig) {
        var items = [];
        var nodes = fig.querySelectorAll('.mp-ink path, .mp-ink text');
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (el.tagName.toLowerCase() === 'path') {
                var len = el.getTotalLength();
                items.push({ kind: 'ring', el: el, len: len });
            } else {
                var spans = el.querySelectorAll('tspan');
                var lines = [];
                for (var j = 0; j < spans.length; j++) lines.push(spans[j].textContent);
                items.push({ kind: 'note', el: el, spans: spans, lines: lines });
            }
        }
        return items;
    }

    function hide(items) {
        items.forEach(function (it) {
            if (it.kind === 'ring') {
                it.el.style.transition = 'none';
                it.el.style.strokeDasharray = it.len + ' ' + it.len;
                it.el.style.strokeDashoffset = it.len;
            } else {
                for (var j = 0; j < it.spans.length; j++) it.spans[j].textContent = '';
            }
        });
    }

    function show(items) {
        items.forEach(function (it) {
            if (it.kind === 'ring') {
                it.el.style.transition = 'none';
                it.el.style.strokeDasharray = '';
                it.el.style.strokeDashoffset = '';
            } else {
                for (var j = 0; j < it.spans.length; j++) it.spans[j].textContent = it.lines[j];
            }
        });
    }

    function type(it, startAt, timers) {
        var total = it.lines.reduce(function (n, l) { return n + l.length; }, 0);
        var t0 = null;
        var tick = function (now) {
            if (t0 === null) t0 = now;
            var shown = Math.min(total, Math.round((now - t0) / CHAR_MS));
            var used = 0;
            for (var j = 0; j < it.spans.length; j++) {
                it.spans[j].textContent = it.lines[j].slice(0, Math.max(0, shown - used));
                used += it.lines[j].length;
            }
            if (shown < total) timers.raf = requestAnimationFrame(tick);
        };
        timers.list.push(setTimeout(function () { timers.raf = requestAnimationFrame(tick); }, startAt));
        return total * CHAR_MS;
    }

    function play(items, timers) {
        stop(timers);
        hide(items);
        var t = LEAD_IN_MS;
        items.forEach(function (it) {
            if (it.kind === 'ring') {
                (function (at) {
                    timers.list.push(setTimeout(function () {
                        it.el.style.transition = 'stroke-dashoffset ' + RING_MS + 'ms linear';
                        it.el.style.strokeDashoffset = '0';
                    }, at));
                })(t);
                t += RING_MS + GAP_MS;
            } else {
                t += type(it, t, timers) + GAP_MS;
            }
        });
    }

    function stop(timers) {
        timers.list.forEach(clearTimeout);
        timers.list = [];
        if (timers.raf) cancelAnimationFrame(timers.raf);
        timers.raf = 0;
    }

    function init() {
        var figs = document.querySelectorAll('[data-ink]');
        if (!figs.length) return;
        if (reduce || !('IntersectionObserver' in window)) return; // finished ink stays as is

        Array.prototype.forEach.call(figs, function (fig) {
            var items = setup(fig);
            var timers = { list: [], raf: 0 };
            var armed = true;
            hide(items);
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (e.intersectionRatio >= 0.5 && armed) {
                        armed = false;
                        var go = function () { play(items, timers); };
                        if (document.fonts && document.fonts.load) {
                            document.fonts.load('22px "Mynerve"').then(go, go);
                        } else {
                            go();
                        }
                    } else if (!e.isIntersecting && !armed) {
                        stop(timers);
                        hide(items);
                        armed = true;
                    }
                });
            }, { threshold: [0, 0.5] });
            io.observe(fig);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
