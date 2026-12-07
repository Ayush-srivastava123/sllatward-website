(() => {
  const dialog = document.getElementById('sw-enquiry-dialog');
  const form = dialog.querySelector('form');
  const key = 'sw-custom-enquiry-shown';
  let shown = false;
  try { shown = sessionStorage.getItem(key) === 'yes'; } catch {}

  function showEnquiry() {
    const openDialog = document.querySelector('dialog[open]');
    if (openDialog) {
      openDialog.addEventListener('close', showEnquiry, { once: true });
      return;
    }
    dialog.showModal();
    try { sessionStorage.setItem(key, 'yes'); } catch {}
  }

  if (!shown) window.setTimeout(showEnquiry, 4000);

  dialog.querySelector('.sw-enquiry-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  form.addEventListener('submit', () => {
    const name = document.getElementById('sw-enquiry-name').value.trim();
    const product = document.getElementById('sw-enquiry-product').value.trim();
    const details = document.getElementById('sw-enquiry-details').value.trim();
    form.elements.text.value = [
      'Hello Slatt Ward, I’d like to enquire about customization.',
      'Name: ' + name,
      'Product or project: ' + product,
      details ? 'Customization details: ' + details : '',
    ].filter(Boolean).join('\n');
  });
})();
