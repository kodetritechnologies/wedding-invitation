document.addEventListener('DOMContentLoaded', () => {
  const configEl = document.getElementById('inviteConfig');
  if (configEl) {
    const groom = configEl.dataset.groom || '';
    const bride = configEl.dataset.bride || '';
    if (groom && bride) {
      document.title = `${groom} & ${bride} - Wedding Invitation`;
    }
  }
});