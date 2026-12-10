document.addEventListener('DOMContentLoaded', () => {
  const configEl = document.getElementById('inviteConfig');
  if (!configEl) return;

  // Subtle smooth scroll interaction or appearance enhancements
  const cards = document.querySelectorAll('.card');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
        }
      });
    }, { threshold: 0.2 });

    cards.forEach(card => {
      card.style.transition = 'opacity 0.6s ease-out';
      observer.observe(card);
    });
  }
});
