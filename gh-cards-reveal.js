/* Grid header: the cursor turns into a card over "cards" (Jen, Dec 5).
   When the black cursor dot is over the word "cards", it morphs into a
   small black playing card (poker proportions, rounded corners, tipped a
   few degrees like the cards on the table), and the parts of the letters
   that sit inside the card turn the theme yellow (#FFFA50). Everything
   outside the card stays the normal blue.

   How: a yellow copy of "cards" sits in a fixed layer above the cursor dot,
   lined up exactly over the real word. A card-shaped mask the same size,
   corners, tilt and position as the cursor only lets the copy show inside it. The mask is
   read from the dot itself every frame, so it follows the dot's grow
   animation exactly. Mouse/trackpad only; touch is unchanged. */
(function () {
    var art = document.querySelector('.gh-art');
    if (!art) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var YELLOW = '#FFFA50';
    // card cursor over "cards" (normal dot is an 18px circle)
    var CARD_W = 44, CARD_H = 62, CARD_R = 6, CARD_TILT = -8; // px, px, px, deg

    var style = document.createElement('style');
    style.textContent = [
        '#gh-cards-lens {',
        '  position: fixed;',
        '  left: 0;',
        '  top: 0;',
        '  margin: 0;',
        '  padding: 0;',
        '  white-space: nowrap;',
        '  color: ' + YELLOW + ';',
        '  pointer-events: none;',
        '  z-index: 1000000;', /* above the cursor dot (999999) */
        '  visibility: hidden;',
        '}',
        '#gh-cards-lens.is-on { visibility: visible; }',
        /* Dark mode (Jen, Dec 5): "cards" is already yellow there and the
           cursor is light, so the letters inside the cursor turn the light
           theme blue instead. */
        ':root[data-theme="dark"] #gh-cards-lens { color: #5E81E2; }', /* light-mode theme blue */
        'html.gh-cards-hover #dot-cursor {',
        '  width: ' + CARD_W + 'px;',
        '  height: ' + CARD_H + 'px;',
        '  border-radius: ' + CARD_R + 'px;',
        '  transform: translate(-50%, -50%) rotate(' + CARD_TILT + 'deg);',
        '  transition: opacity 0.18s ease, width 0.2s ease, height 0.2s ease, border-radius 0.2s ease, transform 0.2s ease;',
        '}',
        /* the dot does not have a transform transition of its own, so give it
           one for the way back too, or the tilt would snap off on leaving */
        '#dot-cursor { transition: opacity 0.18s ease, width 0.15s ease, height 0.15s ease, border-radius 0.15s ease, transform 0.2s ease; }'
    ].join('\n');
    document.head.appendChild(style);

    var lens = document.createElement('div');
    lens.id = 'gh-cards-lens';
    lens.setAttribute('aria-hidden', 'true');
    lens.textContent = 'cards';
    document.body.appendChild(lens);

    // copy the word's type so the yellow letters land exactly on the blue ones
    function copyType() {
        var cs = getComputedStyle(art);
        lens.style.fontFamily = cs.fontFamily;
        lens.style.fontSize = cs.fontSize;
        lens.style.fontWeight = cs.fontWeight;
        lens.style.fontStyle = cs.fontStyle;
        lens.style.letterSpacing = cs.letterSpacing;
        lens.style.lineHeight = cs.lineHeight;
    }

    var raf = 0;
    var hovering = false;

    function frame() {
        var dot = document.getElementById('dot-cursor');
        var a = art.getBoundingClientRect();
        lens.style.transform = 'translate(' + a.left + 'px,' + a.top + 'px)';
        lens.style.width = a.width + 'px';
        lens.style.height = a.height + 'px';

        if (dot) {
            // Read the cursor's live size, corners and tilt every frame so the
            // mask follows the dot-to-card morph exactly, then draw that same
            // rounded rectangle as the mask.
            var cs = getComputedStyle(dot);
            var w = dot.offsetWidth, h = dot.offsetHeight;
            var rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2);
            var deg = 0;
            var mt = cs.transform.match(/matrix\(([^,]+),\s*([^,]+)/);
            if (mt) deg = Math.atan2(parseFloat(mt[2]), parseFloat(mt[1])) * 180 / Math.PI;
            var d = dot.getBoundingClientRect(); // box around the tilted card
            var bw = d.width, bh = d.height;
            var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + bw + '" height="' + bh + '">' +
                '<rect x="' + (bw - w) / 2 + '" y="' + (bh - h) / 2 + '" width="' + w + '" height="' + h +
                '" rx="' + rad + '" transform="rotate(' + deg + ' ' + bw / 2 + ' ' + bh / 2 + ')" fill="#000"/></svg>';
            var m = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
            var pos = (d.left - a.left) + 'px ' + (d.top - a.top) + 'px';
            var size = bw + 'px ' + bh + 'px';
            lens.style.webkitMaskImage = m;
            lens.style.maskImage = m;
            lens.style.webkitMaskRepeat = 'no-repeat';
            lens.style.maskRepeat = 'no-repeat';
            lens.style.webkitMaskPosition = pos;
            lens.style.maskPosition = pos;
            lens.style.webkitMaskSize = size;
            lens.style.maskSize = size;
            var shown = getComputedStyle(dot).opacity > 0.05;
            lens.classList.toggle('is-on', shown);
        }

        // keep running while hovering, and a moment after leaving so the
        // yellow shrinks away with the card instead of cutting off
        if (hovering || (dot && dot.offsetHeight > 19)) {
            raf = requestAnimationFrame(frame);
        } else {
            lens.classList.remove('is-on');
            raf = 0;
        }
    }

    function start() {
        if (!raf) raf = requestAnimationFrame(frame);
    }

    art.addEventListener('pointerenter', function () {
        copyType();
        hovering = true;
        document.documentElement.classList.add('gh-cards-hover');
        start();
    });
    art.addEventListener('pointerleave', function () {
        hovering = false;
        document.documentElement.classList.remove('gh-cards-hover');
        start();
    });
})();
