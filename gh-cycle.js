/* Grid header: one quality at a time (Jen, Dec 5).
   "Designing as if playing with cards, with ___." cycles through
   intentionality, playfulness and the desire to challenge. Each phrase is
   split into letters; the letters fade in one after another, the phrase
   holds, then its letters fade out before the next one comes in.
   The fade itself lives in style.css (.gh-ch). */
(function () {
    var box = document.querySelector('.gh-cycle');
    if (!box) return;
    var phrases = Array.prototype.slice.call(box.querySelectorAll('.gh-cycle-phrase'));
    if (phrases.length < 2) return;

    var HOLD = 2600;   // how long a phrase stays fully visible (ms)
    var IN_STEP = 40;  // gap between letters fading in (matches style.css)
    var OUT_STEP = 18; // gap between letters fading out (matches style.css)

    // Split each phrase into letters. Words stay together so a phrase
    // never breaks in the middle of a word.
    phrases.forEach(function (p) {
        var words = p.textContent.split(' ');
        var i = 0;
        p.textContent = '';
        words.forEach(function (word, wi) {
            var w = document.createElement('span');
            w.className = 'gh-w';
            for (var k = 0; k < word.length; k++) {
                var ch = document.createElement('span');
                ch.className = 'gh-ch';
                ch.style.setProperty('--i', i);
                ch.textContent = word[k];
                w.appendChild(ch);
                i++;
            }
            p.appendChild(w);
            if (wi < words.length - 1) {
                p.appendChild(document.createTextNode(' '));
                i++;
            }
        });
        p.dataset.n = i;
    });

    var cur = 0;
    phrases.forEach(function (p, i) { if (p.classList.contains('is-on')) cur = i; });
    phrases[cur].classList.add('is-on');

    function inTime(p) { return Number(p.dataset.n) * IN_STEP + 500; }
    function outTime(p) { return Number(p.dataset.n) * OUT_STEP + 350; }

    function next() {
        // wait while the tab is in the background
        if (document.hidden) { setTimeout(next, 1000); return; }
        var out = phrases[cur];
        out.classList.remove('is-on');
        cur = (cur + 1) % phrases.length;
        setTimeout(function () {
            phrases[cur].classList.add('is-on');
            setTimeout(next, inTime(phrases[cur]) + HOLD);
        }, outTime(out) + 120);
    }

    setTimeout(next, HOLD + 1500);
})();
