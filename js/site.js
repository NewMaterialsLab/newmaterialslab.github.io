/* Shared behaviour: theme toggle, mobile menu, copy buttons, publication filters. */
(function () {
    'use strict';

    var root = document.documentElement;

    /* Theme. The stored choice is applied by the inline script in <head>; this keeps the button in step. */
    var themeButton = document.getElementById('theme-toggle');
    function currentTheme() {
        var set = root.getAttribute('data-theme');
        if (set) { return set; }
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    function labelTheme() {
        if (!themeButton) { return; }
        var dark = currentTheme() === 'dark';
        themeButton.setAttribute('aria-pressed', dark ? 'true' : 'false');
        themeButton.querySelector('span').textContent = dark ? 'Light mode' : 'Dark mode';
    }
    if (themeButton) {
        themeButton.addEventListener('click', function () {
            var next = currentTheme() === 'dark' ? 'light' : 'dark';
            root.setAttribute('data-theme', next);
            try { localStorage.setItem('nml-theme', next); } catch (e) { /* private mode: the choice lasts for this page only */ }
            labelTheme();
            document.dispatchEvent(new CustomEvent('nml:theme'));
        });
        labelTheme();
    }

    /* Mobile menu */
    var header = document.querySelector('.site-header');
    var navButton = document.getElementById('nav-toggle');
    if (header && navButton) {
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && header.classList.contains('is-open')) { navButton.click(); navButton.focus(); }
        });
        navButton.addEventListener('click', function () {
            var open = header.classList.toggle('is-open');
            navButton.setAttribute('aria-expanded', open ? 'true' : 'false');
            navButton.querySelector('span').textContent = open ? 'Close' : 'Menu';
        });
    }

    /* Copy buttons: <button data-copy="text"> */
    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve, reject) {
            var area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            var ok = false;
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            document.body.removeChild(area);
            if (ok) { resolve(); } else { reject(new Error('copy failed')); }
        });
    }
    document.addEventListener('click', function (event) {
        var button = event.target.closest('[data-copy]');
        if (!button) { return; }
        var original = button.getAttribute('data-label') || button.textContent;
        button.setAttribute('data-label', original);
        copyText(button.getAttribute('data-copy')).then(function () {
            button.textContent = 'Copied';
        }, function () {
            button.textContent = 'Could not copy';
        }).then(function () {
            setTimeout(function () { button.textContent = original; }, 2200);
        });
    });

    /* Publication search and filters */
    var list = document.getElementById('publication-list');
    if (list) {
        var items = Array.prototype.slice.call(list.querySelectorAll('.work'));
        var headings = Array.prototype.slice.call(list.querySelectorAll('.year-heading'));
        var search = document.getElementById('pub-search');
        var status = document.getElementById('pub-status');
        var reset = document.getElementById('pub-reset');
        /* Filter group -> the data attribute on each entry that holds its values. */
        var groups = { year: 'year', topic: 'topics', person: 'people' };
        var state = { year: 'all', topic: 'all', person: 'all' };

        /* Each entry gets a "Copy citation" button built from its own text. */
        items.forEach(function (item) {
            var clean = function (selector) { return item.querySelector(selector).textContent.replace(/\s+/g, ' ').trim(); };
            var citation = clean('.work__authors').replace(/\.$/, '') + '. ' + clean('h3') + '. ' +
                clean('.work__journal') + ' (' + item.dataset.year + '). ' + item.querySelector('h3 a').href;
            item.dataset.text = item.textContent.replace(/\s+/g, ' ').toLowerCase();
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'button button--ghost button--small';
            button.textContent = 'Copy citation';
            button.setAttribute('data-copy', citation);
            item.querySelector('.button-row').appendChild(button);
        });

        function apply() {
            var query = search.value.trim().toLowerCase();
            var shown = 0;
            items.forEach(function (item) {
                var match = Object.keys(groups).every(function (group) {
                    return state[group] === 'all' ||
                        (item.dataset[groups[group]] || '').split(' ').indexOf(state[group]) !== -1;
                }) && (query === '' || item.dataset.text.indexOf(query) !== -1);
                item.hidden = !match;
                if (match) { shown += 1; }
            });
            headings.forEach(function (heading) {
                var year = heading.dataset.year;
                heading.hidden = !items.some(function (item) { return item.dataset.year === year && !item.hidden; });
            });
            status.textContent = shown === 0
                ? 'No publications match. Clear the filters to see them all.'
                : (shown === items.length ? 'Showing all publications.' : 'Showing the publications that match.');
            reset.hidden = shown === items.length;
        }

        function press(group, value) {
            state[group] = value;
            document.querySelectorAll('.filters [data-filter="' + group + '"]').forEach(function (chip) {
                chip.setAttribute('aria-pressed', chip.getAttribute('data-value') === value ? 'true' : 'false');
            });
        }
        document.querySelectorAll('.filters [data-filter]').forEach(function (chip) {
            chip.addEventListener('click', function () {
                press(chip.getAttribute('data-filter'), chip.getAttribute('data-value'));
                apply();
            });
        });
        search.addEventListener('input', apply);
        var wanted = new URLSearchParams(location.search).get('topic');
        if (wanted && document.querySelector('.filters [data-filter="topic"][data-value="' + wanted.replace(/[^a-z]/g, '') + '"]')) { press('topic', wanted.replace(/[^a-z]/g, '')); }
        reset.addEventListener('click', function () {
            search.value = '';
            Object.keys(groups).forEach(function (group) { press(group, 'all'); });
            apply();
        });
        apply();
        var target = wanted && location.hash && document.getElementById(location.hash.slice(1));
        if (target) { target.scrollIntoView(); }
    }
})();

/* wget commands: show the address this page is really served from. */
(function () {
    'use strict';
    if (location.protocol.indexOf('http') !== 0) { return; }
    document.querySelectorAll('.command[data-file]').forEach(function (box) {
        var command = 'wget ' + new URL(box.getAttribute('data-file'), location.href).href;
        box.querySelector('code').textContent = command;
        box.querySelector('[data-copy]').setAttribute('data-copy', command);
    });
})();

/* Figures: select one to see it larger. */
(function () {
    'use strict';
    var dialog = null;
    document.addEventListener('click', function (event) {
        var trigger = event.target.closest('.zoom');
        if (!trigger) { return; }
        /* Without showModal the link simply opens the image. */
        if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) { return; }
        event.preventDefault();
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.className = 'lightbox';
            var form = document.createElement('form');
            form.method = 'dialog';
            var close = document.createElement('button');
            close.className = 'button button--small';
            close.textContent = 'Close';
            form.appendChild(close);
            dialog.appendChild(form);
            dialog.appendChild(document.createElement('img'));
            dialog.addEventListener('click', function (e) { if (e.target === dialog) { dialog.close(); } });
            document.body.appendChild(dialog);
        }
        var img = dialog.querySelector('img');
        img.removeAttribute('src');
        img.src = trigger.getAttribute('href');
        img.alt = trigger.querySelector('img').alt;
        dialog.classList.toggle('lightbox--photo', trigger.classList.contains('zoom--cover'));
        dialog.showModal();
        dialog.scrollTop = 0;
        dialog.scrollLeft = 0;
    });
})();

/* Page bar: under the black top bar, a frosted strip with the page's name and, on a long page, its parts.
   The part on screen is marked as the reader scrolls. */
(function () {
    var hero = document.querySelector('.page-hero');
    var h1 = hero && hero.querySelector('h1');
    if (!h1) { return; }
    var heads = Array.prototype.filter.call(document.querySelectorAll('main h2'), function (h) {
        return !h.closest('.page-hero') && h.textContent.trim();
    });
    var bar = document.createElement('nav'), inner = document.createElement('div'), title = document.createElement('a');
    bar.className = 'subnav';
    bar.setAttribute('aria-label', 'On this page');
    inner.className = 'container subnav__inner';
    title.className = 'subnav__title';
    title.href = '#main';
    title.textContent = h1.textContent.trim();
    inner.appendChild(title);
    var links = [];
    if (heads.length >= 3 && !document.querySelector('.filters')) {
        var list = document.createElement('ol');
        heads.forEach(function (h, i) {
            var host = h.closest('article[id], section[id]');
            if (!host || host.querySelector('h2') !== h) { if (!h.id) { h.id = 'part-' + (i + 1); } host = h; }
            var li = document.createElement('li'), a = document.createElement('a');
            a.href = '#' + host.id;
            if (h.dataset.nav) { a.textContent = h.dataset.nav; } else { a.innerHTML = h.innerHTML; }
            a.title = h.textContent.trim();
            li.appendChild(a); list.appendChild(li);
            links.push({ a: a, el: host });
        });
        inner.appendChild(list);
    }
    bar.appendChild(inner);
    var header = document.querySelector('.site-header');
    header.parentNode.insertBefore(bar, header.nextSibling);
    if (!links.length || !('IntersectionObserver' in window)) { return; }
    var seen = new Map();
    var mark = function () {
        var best = null;
        links.forEach(function (l) { var r = seen.get(l.el); if (r && (!best || r.top < best.top)) { best = { top: r.top, l: l }; } });
        links.forEach(function (l) { if (best && l === best.l) { l.a.setAttribute('aria-current', 'true'); } else { l.a.removeAttribute('aria-current'); } });
    };
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { seen.set(e.target, e.boundingClientRect); } else { seen.delete(e.target); } });
        mark();
    }, { rootMargin: '-110px 0px -55% 0px' });
    links.forEach(function (l) { io.observe(l.el); });
})();

(function () {
    'use strict';
    var root = document.documentElement;
    var video = document.querySelector('.hero__bg');
    var pause = document.getElementById('hero-pause');
    if (video && pause) {
        pause.addEventListener('click', function () {
            var paused = pause.getAttribute('aria-pressed') !== 'true';
            if (paused) { video.pause(); } else { video.play(); }
            pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
            pause.querySelector('span').textContent = paused ? 'Play background video' : 'Pause background video';
        });
    }

    var header = document.querySelector('.site-header');
    if (header && document.querySelector('.hero--video')) {
        root.classList.add('has-hero');
        var ticking = false;
        var onScroll = function () {
            if (ticking) { return; }
            ticking = true;
            window.requestAnimationFrame(function () {
                header.classList.toggle('is-scrolled', window.scrollY > 8);
                ticking = false;
            });
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !('IntersectionObserver' in window) || !window.requestAnimationFrame) { return; }
    root.classList.add('motion');

    Array.prototype.forEach.call(document.querySelectorAll('.hero--video h1, .page-hero h1'), function (h) {
        if (h.children.length) { return; }
        var words = h.textContent.trim().split(/\s+/);
        h.setAttribute('aria-label', h.textContent.trim());
        h.textContent = '';
        words.forEach(function (w, i) {
            var outer = document.createElement('span');
            var inner = document.createElement('span');
            outer.className = 'word';
            outer.setAttribute('aria-hidden', 'true');
            inner.textContent = w;
            inner.style.setProperty('--w', String(i));
            outer.appendChild(inner);
            h.appendChild(outer);
            if (i < words.length - 1) { h.appendChild(document.createTextNode(' ')); }
        });
    });

    Array.prototype.forEach.call(document.querySelectorAll('.page-hero .emblem circle'), function (c) {
        c.style.setProperty('--e', String((parseFloat(c.getAttribute('cx')) || 0) / 132));
    });

    Array.prototype.forEach.call(document.querySelectorAll('.pipeline svg'), function (svg) {
        Array.prototype.forEach.call(svg.querySelectorAll('path, rect'), function (p) {
            if (p.closest('[fill="currentColor"]') && !p.hasAttribute('stroke')) { return; }
            if (p.hasAttribute('stroke-dasharray')) { return; }
            p.setAttribute('pathLength', '1');
        });
        Array.prototype.forEach.call(svg.querySelectorAll('circle'), function (c, i) {
            c.style.setProperty('--c', String(i));
        });
    });

    function countUp(el, ms, wait) {
        if (!el || el.children.length) { return; }
        var final = el.textContent;
        var re = /\d+(?:\.\d+)?/g;
        var nums = (final.match(re) || []).map(function (s) {
            return { v: parseFloat(s), d: (s.split('.')[1] || '').length };
        });
        if (!nums.length) { return; }
        var paint = function (e) {
            var i = 0;
            el.textContent = final.replace(re, function () { var n = nums[i++]; return (n.v * e).toFixed(n.d); });
        };
        paint(0);
        window.setTimeout(function () {
            var start = null;
            var frame = function (t) {
                if (start === null) { start = t; }
                var p = Math.min(1, (t - start) / ms);
                paint(1 - Math.pow(1 - p, 4));
                if (p < 1) { window.requestAnimationFrame(frame); } else { el.textContent = final; }
            };
            window.requestAnimationFrame(frame);
        }, wait || 0);
    }

    Array.prototype.forEach.call(document.querySelectorAll('.hero__stats dd a'), function (a, i) {
        countUp(a, 1600, 700 + i * 90);
    });

    var items = document.querySelectorAll('.section__head, .pipeline > li, .keyfigs > li, .work, .person, .results-grid > .card, .article, .clip, .download, .gb, #mission .stage-3d, #mission .facts, #research .prose, #research .flow');
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) { return; }
            e.target.classList.add('is-in');
            io.unobserve(e.target);
            if (e.target.matches('.keyfigs > li')) { countUp(e.target.querySelector('strong'), 1400, 120 + (parseInt(e.target.style.getPropertyValue('--d'), 10) || 0) * 90); }
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    Array.prototype.forEach.call(items, function (el) {
        if (el.matches('.pipeline > li, .keyfigs > li, .person')) {
            el.style.setProperty('--d', String(Array.prototype.indexOf.call(el.parentElement.children, el) % 4));
        }
        el.classList.add('reveal');
        io.observe(el);
    });

    /* Spinning 3D logo: the lab's octahedron, drawn on a small canvas in the top bar. */
    (function () {
        var img = document.querySelector('.site-header .brand img');
        if (!img || !document.createElement('canvas').getContext) { return; }
        var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var canvas = document.createElement('canvas');
        canvas.className = 'logo3d';
        canvas.setAttribute('aria-hidden', 'true');
        img.replaceWith(canvas);
        var ctx = canvas.getContext('2d');
        var V = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
        var E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]];
        var teal = '#1EA0A0', hole = '#061114';
        function draw(t) {
            var dpr = window.devicePixelRatio || 1;
            var s = canvas.clientWidth || 30;
            if (canvas.width !== Math.round(s * dpr)) { canvas.width = canvas.height = Math.round(s * dpr); }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, s, s);
            var a = t * 0.0007, tilt = 0.32, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
            var r = s * 0.42, c = s / 2, lw = Math.max(1, r * 0.06);
            var P = V.map(function (v) {
                var x = v[0] * ca + v[2] * sa, z = -v[0] * sa + v[2] * ca, y = v[1];
                var y2 = y * ct - z * st, z2 = y * st + z * ct;
                return { x: c + x * r, y: c - y2 * r, z: z2 };
            });
            ctx.lineCap = 'round';
            ctx.strokeStyle = teal;
            ctx.lineWidth = lw;
            E.forEach(function (e) {
                ctx.beginPath(); ctx.moveTo(P[e[0]].x, P[e[0]].y); ctx.lineTo(P[e[1]].x, P[e[1]].y); ctx.stroke();
            });
            var items = P.map(function (p) { return { p: p, z: p.z, node: true }; });
            items.push({ p: { x: c, y: c }, z: 0, node: false });
            items.sort(function (u, w) { return u.z - w.z; });
            items.forEach(function (it) {
                ctx.beginPath();
                if (it.node) {
                    ctx.arc(it.p.x, it.p.y, r * (0.155 + 0.01 * it.z), 0, Math.PI * 2);
                    ctx.fillStyle = hole; ctx.fill(); ctx.lineWidth = lw; ctx.stroke();
                } else {
                    ctx.arc(it.p.x, it.p.y, r * 0.09, 0, Math.PI * 2);
                    ctx.fillStyle = teal; ctx.fill();
                }
            });
        }
        if (still) { draw(900); return; }
        function loop(t) { if (!document.hidden) { draw(t); } window.requestAnimationFrame(loop); }
        window.requestAnimationFrame(loop);
    })();
})();
