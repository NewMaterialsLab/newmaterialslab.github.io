/* Explainer and paper videos (captions from videos/KEY.vtt): vertical files on phones held upright and horizontal files elsewhere, one video playing at a time,
   playlists inside articles (figure.vidbox[data-list]) and "watch" links that open the video in a dialog (a.watch[data-video]). */
(function () {
    var VIDEOS = {
        'lab': { title: 'An introduction to New Materials Lab', length: '1:09' },
        'phonons': { title: 'What carries heat in a crystal', length: '1:28' },
        'pipeline': { title: 'How a neural-network potential is made', length: '1:45' },
        'forces': { title: 'What a force is, and how the model learns it', length: '1:44' },
        'green-kubo': { title: 'How heat conduction is read from noise', length: '1:37' },
        'tetrahedrite': { title: 'When a crystal does not sit still', length: '1:16' },
        'paper-wgs': { title: 'A pinch of potassium for hydrogen', length: '1:25' },
        'paper-co2': { title: 'Turning CO₂ into alcohols', length: '1:19' },
        'paper-qp': { title: 'Hot crystals beyond the harmonic picture', length: '1:40' },
        'paper-zt': { title: 'Charting the ZT of a whole family', length: '1:20' },
        'paper-hes': { title: 'A cocktail of metals for thermoelectrics', length: '1:21' }
    };
    var upright = window.matchMedia('(max-width: 700px) and (orientation: portrait)');

    function file(key, mode, ext) { return 'videos/' + key + '-' + mode + ext; }

    function fit(v, force) {
        var mode = upright.matches ? 'v' : 'h';
        var key = v.getAttribute('data-key');
        if (!key || (!force && v.getAttribute('data-mode') === mode) || (!force && !v.paused && !v.ended)) { return; }
        var src = file(key, mode, '.mp4');
        var cc = 'videos/' + key + '.vtt', old = v.querySelector('track');
        if (!old || old.getAttribute('src') !== cc) {
            var tr = document.createElement('track');
            tr.kind = 'captions'; tr.srclang = 'en'; tr.label = 'English'; tr.src = cc;
            if (old) { v.replaceChild(tr, old); } else { v.appendChild(tr); }
        }
        v.setAttribute('data-mode', mode);
        v.setAttribute('poster', file(key, mode, '.jpg'));
        v.setAttribute('width', mode === 'v' ? '1080' : '1920');
        v.setAttribute('height', mode === 'v' ? '1920' : '1080');
        v.classList.toggle('is-vertical', mode === 'v');
        if (v.getAttribute('src') !== src) {
            v.setAttribute('src', src);
            v.load();
        }
    }

    function all() { return Array.prototype.slice.call(document.querySelectorAll('video[data-key]')); }

    function only(v) {
        v.addEventListener('play', function () {
            all().forEach(function (o) { if (o !== v && !o.paused) { o.pause(); } });
        });
    }

    all().forEach(function (v) { only(v); fit(v); });

    Array.prototype.slice.call(document.querySelectorAll('figure.vidbox[data-list]')).forEach(function (box) {
        var v = box.querySelector('video[data-key]');
        var keys = box.getAttribute('data-list').split(/\s+/).filter(function (k) { return VIDEOS[k]; });
        if (!v || keys.length < 2) { return; }
        var tabs = document.createElement('div');
        tabs.className = 'vidbox__tabs';
        tabs.setAttribute('role', 'group');
        tabs.setAttribute('aria-label', 'Choose a video');
        keys.forEach(function (k) {
            var b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('aria-pressed', k === v.getAttribute('data-key') ? 'true' : 'false');
            b.innerHTML = '<span></span><small></small>';
            b.firstChild.textContent = VIDEOS[k].title;
            b.lastChild.textContent = VIDEOS[k].length;
            b.addEventListener('click', function () {
                if (v.getAttribute('data-key') === k) { return; }
                v.pause();
                v.setAttribute('data-key', k);
                v.setAttribute('aria-label', 'Video: ' + VIDEOS[k].title);
                fit(v, true);
                Array.prototype.slice.call(tabs.children).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
            });
            tabs.appendChild(b);
        });
        box.insertBefore(tabs, v.nextSibling);
    });

    var dialog = null;
    var player = null;
    function open(key) {
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.className = 'vidmodal';
            var form = document.createElement('form');
            form.method = 'dialog';
            form.innerHTML = '<p class="vidmodal__title"></p><button type="submit" class="icon-button" aria-label="Close the video">Close</button>';
            player = document.createElement('video');
            player.controls = true;
            player.setAttribute('playsinline', '');
            player.preload = 'auto';
            only(player);
            dialog.appendChild(form);
            dialog.appendChild(player);
            dialog.addEventListener('click', function (e) { if (e.target === dialog) { dialog.close(); } });
            dialog.addEventListener('close', function () { player.pause(); });
            document.body.appendChild(dialog);
        }
        dialog.querySelector('.vidmodal__title').textContent = VIDEOS[key].title + ' · ' + VIDEOS[key].length;
        player.setAttribute('data-key', key);
        player.setAttribute('aria-label', 'Video: ' + VIDEOS[key].title);
        fit(player, true);
        dialog.showModal();
        var p = player.play();
        if (p && p.catch) { p.catch(function () {}); }
    }

    Array.prototype.slice.call(document.querySelectorAll('a.watch[data-video]')).forEach(function (a) {
        var key = a.getAttribute('data-video');
        if (!VIDEOS[key]) { return; }
        a.addEventListener('click', function (e) {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0 || typeof HTMLDialogElement === 'undefined') { return; }
            e.preventDefault();
            open(key);
        });
    });

    var hero = document.querySelector('video.hero__bg');
    function heroPoster() { if (hero) { hero.setAttribute('poster', upright.matches ? 'videos/hero-v.jpg' : 'videos/hero-h.jpg'); } }
    heroPoster();

    function refit() { heroPoster(); all().forEach(function (v) { fit(v); }); }
    if (upright.addEventListener) { upright.addEventListener('change', refit); } else if (upright.addListener) { upright.addListener(refit); }
})();
