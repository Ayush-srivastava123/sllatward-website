const customizationBanner = document.querySelector('.sw-custom-ticker');
const customizationToggle = customizationBanner?.querySelector('.sw-custom-ticker-toggle');

if (customizationToggle) {
  customizationToggle.addEventListener('click', () => {
    const paused = customizationToggle.getAttribute('aria-pressed') === 'true';
    customizationToggle.setAttribute('aria-pressed', String(!paused));
  });
  customizationBanner.classList.add('is-ready');
}
