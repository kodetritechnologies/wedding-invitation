document.addEventListener('DOMContentLoaded', () => {
  const config = document.getElementById('inviteConfig');
  if (config) {
    const groom = config.dataset.groom;
    const bride = config.dataset.bride;
    if (groom && bride && !document.title.includes(groom)) {
      document.title = `Wedding Invitation – ${groom} & ${bride}`;
    }
  }

  // Subtle scroll reveal touch
  const cards = document.querySelectorAll('.card');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
        }
      });
    }, { threshold: 0.2 });

    cards.forEach(card => observer.observe(card));
  }
});