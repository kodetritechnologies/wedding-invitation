
;

(function () {
  function hidePreviewLoader() {
    var loader = document.getElementById('im-preview-loader');
    if (!loader || loader.dataset.hidden === '1') return;
    loader.dataset.hidden = '1';

    var percentEl = document.getElementById('im-preview-loader-percent');
    var ringEl = document.getElementById('im-preview-loader-ring');
    if (percentEl) percentEl.textContent = '100%';
    if (ringEl) ringEl.style.strokeDashoffset = '0';

    loader.style.transition = 'opacity 0.45s ease, visibility 0.45s ease';
    loader.style.opacity = '0';
    loader.style.visibility = 'hidden';
    loader.style.pointerEvents = 'none';
    setTimeout(function () {
      if (loader && loader.parentNode) {
        loader.parentNode.removeChild(loader);
      }
    }, 500);
  }

  if (document.readyState === 'complete') {
    hidePreviewLoader();
  } else {
    window.addEventListener('load', hidePreviewLoader);
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(hidePreviewLoader, 600);
    });
    setTimeout(hidePreviewLoader, 2500);
  }
})();
