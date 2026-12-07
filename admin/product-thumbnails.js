async function showProductThumbnails() {
  const response = await fetch('./product-thumbnails.json', { cache: 'no-store' });
  if (!response.ok) return;
  const images = await response.json();
  const selector = 'a[class*="-ListCardLink"][href^="#/collections/products/entries/"]';

  function updateRows() {
    for (const row of document.querySelectorAll(selector)) {
      const slug = row.hash.split('/').at(-1);
      if (!Object.hasOwn(images, slug)) continue;

      const image = new URL(images[slug], location.origin);
      if (image.origin !== location.origin || !image.pathname.startsWith('/wp-content/uploads/')) continue;

      row.style.setProperty('--slatt-thumbnail', `url(${JSON.stringify(image.href)})`);
      row.dataset.slattThumbnail = '';
    }
  }

  updateRows();
  const observer = new MutationObserver(updateRows);
  observer.observe(document.body, { childList: true, subtree: true });
}

showProductThumbnails().catch(error => console.warn('Product thumbnails could not load.', error));
