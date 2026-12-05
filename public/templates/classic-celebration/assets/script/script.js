document.addEventListener('DOMContentLoaded', () => {
  const configEl = document.getElementById('inviteConfig');
  if (configEl) {
    const coupleNames = `${configEl.dataset.groom || ''} & ${configEl.dataset.bride || ''}`.trim();
    if (coupleNames && coupleNames !== '&') {
      document.title = `Wedding Invitation – ${coupleNames}`;
    }
  }

  // Subtle smooth scroll interaction support between invitation cards
  const cards = document.querySelectorAll('.card');
  if ('IntersectionObserver' in window && cards.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }
      });
    }, { threshold: 0.15 });

    cards.forEach((card, index) => {
      if (index > 0) {
        card.style.opacity = '0.9';
        card.style.transform = 'translateY(12px)';
      }
      observer.observe(card);
    });
  }
});