/* Videos page: vertical files on phones held upright, horizontal files elsewhere; one video plays at a time. */
(function () {
    var videos = Array.prototype.slice.call(document.querySelectorAll('video[data-h][data-v]'));
    if (!videos.length) { return; }
    var upright = window.matchMedia('(max-width: 700px) and (orientation: portrait)');

    function pick() {
        var mode = upright.matches ? 'v' : 'h';
        videos.forEach(function (v) {
            if (v.getAttribute('data-mode') === mode || (!v.paused && !v.ended)) { return; }
            var src = v.getAttribute('data-' + mode);
            v.setAttribute('data-mode', mode);
            v.setAttribute('poster', src.replace(/\.mp4$/, '.jpg'));
            v.setAttribute('width', mode === 'v' ? '1080' : '1920');
            v.setAttribute('height', mode === 'v' ? '1920' : '1080');
            v.classList.toggle('is-vertical', mode === 'v');
            if (v.getAttribute('src') !== src) {
                v.setAttribute('src', src);
                v.load();
            }
        });
    }

    videos.forEach(function (v) {
        v.addEventListener('play', function () {
            videos.forEach(function (o) { if (o !== v && !o.paused) { o.pause(); } });
        });
    });
    if (upright.addEventListener) { upright.addEventListener('change', pick); } else if (upright.addListener) { upright.addListener(pick); }
    pick();
})();
