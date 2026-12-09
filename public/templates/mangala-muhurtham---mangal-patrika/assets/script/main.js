document.addEventListener('DOMContentLoaded', function() {
  const scriptSrc = document.currentScript && document.currentScript.src;
  const imageBase = scriptSrc ? new URL('../images/', scriptSrc).href : 'assets/images/';
  
  const loader = document.getElementById('im-preview-loader');
  if (loader) {
    setTimeout(() => {
      loader.style.opacity = '0';
      setTimeout(() => loader.remove(), 500);
    }, 600);
  }

  const tapBtn = document.querySelector('[data-hero-tap]');
  const video = document.querySelector('.im-hero-video-nc__video');
  const poster = document.querySelector('.im-hero-video-nc__poster-overlay');
  
  if (tapBtn && video) {
    tapBtn.addEventListener('click', function() {
      if (poster) poster.style.display = 'none';
      video.play();
      tapBtn.style.display = 'none';
      document.body.classList.remove('is-scroll-locked');
    });
  }

  const scrollBtn = document.querySelector('[data-scroll-next-section]');
  if (scrollBtn) {
    scrollBtn.addEventListener('click', function() {
      window.scrollBy({ top: window.innerHeight, behavior: 'smooth' });
    });
  }
});
