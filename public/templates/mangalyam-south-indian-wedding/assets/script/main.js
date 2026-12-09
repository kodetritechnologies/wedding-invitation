const scriptSrc = document.currentScript && document.currentScript.src;
const imageBase = scriptSrc ? new URL('../images/', scriptSrc).href : 'assets/images/';
document.addEventListener('DOMContentLoaded', () => {
  const configDiv = document.getElementById('inviteConfig');
  if (configDiv) {
    const groomName = configDiv.dataset.groomName;
    const brideName = configDiv.dataset.brideName;
    console.log('Invitation for:', groomName, 'and', brideName);
  }
  const tapBtn = document.querySelector('[data-hero-tap]');
  const hero = document.querySelector('.im-hero-video-nc');
  if (tapBtn && hero) {
    tapBtn.addEventListener('click', () => {
      hero.classList.remove('is-waiting-tap', 'is-scroll-locked');
      const video = hero.querySelector('video');
      if (video) {
        video.play().catch(err => console.log('Autoplay prevented:', err));
      }
    });
  }
});