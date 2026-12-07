import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { productThumbnails } from './product-thumbnails.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, '_site');
const content = process.env.CATALOGUE_CONTENT_DIR || path.join(root, 'content', 'products');
const chunkSize = 12;
const categories = new Map([
  ['sculptures', 'Sculptures'],
  ['sculptures/animal-sculptures', 'Animal sculptures'],
  ['sculptures/bhagwan-sculptures', 'Bhagwan sculptures'],
  ['sculptures/human-sculptures', 'Human sculptures'],
  ['sculptures/portrait-sculpture', 'Portrait sculptures'],
  ['sculp-light', 'Sculp Light'],
  ['artifacts', 'Artifacts'],
  ['vases', 'Vases'],
  ['modern-art', 'Modern Art'],
]);
const legacySearch = new Map(JSON.parse(fs.readFileSync(path.join(root, 'slatt-catalogue.json'), 'utf8'))
  .map(item => [item.slug, item]));
const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const shell = homepage.match(/^([\s\S]*?<body class="sw-home">)([\s\S]*?)<main>[\s\S]*?<\/main>([\s\S]*)$/);
if (!shell) throw new Error('The storefront header or footer could not be found.');

const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—' };
function text(value) {
  return value.replace(/<[^>]+>/g, ' ').replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (match, key) => {
    if (key.startsWith('#')) {
      const number = Number(key.replace(/^#x/i, '0x').replace(/^#/, ''));
      return number >= 0 && number <= 0x10ffff ? String.fromCodePoint(number) : match;
    }
    return entities[key.toLowerCase()] ?? match;
  }).replace(/\s+/g, ' ').trim();
}

function escape(value) {
  return String(value).replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function url(product) {
  return `/product/${product.slug}/`;
}

function paragraph(value) {
  return value.trim().split(/\r?\n\s*\r?\n/).map(part => `<p>${escape(part.trim())}</p>`).join('\n');
}

function publishedPage(title, description, main) {
  const head = shell[1]
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)} | Slatt Ward</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${escape(description)}">`)
    .replace('class="sw-home"', 'class="sw-home sw-signature-product"');
  const header = shell[2].replace(' aria-current="page"', '').replace('href="#projects"', 'href="/#projects"');
  const footer = shell[3].replace('href="#collections"', 'href="/#collections"');
  return head + header + main + footer;
}

function write(route, data) {
  const target = path.join(output, route);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data);
}

function readProducts() {
  const products = fs.readdirSync(content).filter(name => name.endsWith('.json')).map(name => {
    const slug = name.slice(0, -5);
    const data = { description: '', ...JSON.parse(fs.readFileSync(path.join(content, name), 'utf8')) };
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug) ||
        !['title', 'image'].every(key => typeof data[key] === 'string' && data[key].trim()) ||
        typeof data.description !== 'string' ||
        !categories.has(data.category) || (data.sku != null && typeof data.sku !== 'string') ||
        (data.signature != null && (!Number.isInteger(data.signature) || data.signature < 1)) ||
        (data.published != null && typeof data.published !== 'boolean')) {
      throw new Error(`Invalid product fields in ${name}.`);
    }
    const image = data.image.startsWith('/') ? data.image : '/' + data.image;
    if (!/^\/wp-content\/uploads\/(?!.*(?:\/\.\.?\/|[?#\\]))[^<>]+\.(?:webp|png|jpe?g|avif|gif)$/i.test(image) ||
        !fs.existsSync(path.join(root, image.slice(1)))) {
      throw new Error(`Select an uploaded image for ${name}.`);
    }
    return { ...data, image, slug };
  });
  return products.filter(product => product.published !== false)
    .sort((first, second) => first.title.localeCompare(second.title));
}

function enquiry(product) {
  const message = `Hello Slatt Ward, I would like to enquire about ${product.title}.\nhttps://sllatward.com${url(product)}\nPlease share available sizes, finishes and pricing.`;
  return `https://wa.me/971505980675?text=${encodeURIComponent(message)}`;
}

function productPage(product, legacy) {
  const short = /(<div class="woocommerce-product-details__short-description"[^>]*>)([\s\S]*?)(<\/div>)/;
  if (legacy && short.test(legacy)) {
    const description = text(legacy.match(short)[2]) === product.description
      ? legacy : legacy.replace(short, (_, open, _body, close) => open + paragraph(product.description) + close);
    let result = description
      .replace(/(<h1\b[^>]*class="[^"]*\bproduct_title\b[^"]*"[^>]*>)[\s\S]*?(<\/h1>)/, (_, open, close) => open + escape(product.title) + close)
      .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(product.title)} | Slatt Ward</title>`)
      .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*(")/g, (_, open, close) => open + escape(product.description) + close)
      .replace(/(<meta property="og:title" content=")[^"]*(")/g, (_, open, close) => open + escape(product.title) + close)
      .replace(/(<span class="meta-label">Categor(?:y|ies):<\/span>)[\s\S]*?<a[^>]+rel="tag"[^>]*>[^<]*<\/a>(?:\s*<span class="meta-sep">[^<]*<\/span>\s*<a[^>]+rel="tag"[^>]*>[^<]*<\/a>)*/, (_, label) =>
        `${label} <a href="/product-category/${product.category}/" rel="tag">${escape(categories.get(product.category))}</a>`)
      .replace(/(<span class="sku"[^>]*>)[^<]*(<\/span>)/, (_, open, close) => open + escape(product.sku || '') + close)
      .replace(/<a\b[^>]*data-product-name="[^"]+"[^>]*>/g, tag => tag
        .replace(/href="https:\/\/wa\.me\/[^"]+"/, () => `href="${enquiry(product)}"`)
        .replace(/data-product-name="[^"]+"/, () => `data-product-name="${escape(product.title)}"`)
        .replace(/data-product-url="[^"]+"/, () => `data-product-url="https://sllatward.com${url(product)}"`));
    const originalImage = legacySearch.get(product.slug)?.image;
    if (originalImage !== product.image) {
      result = result.replace(/(<figure[^>]*class="woocommerce-product-gallery__image"[^>]*>\s*)<a[^>]*>\s*<img\b[^>]*>\s*<\/a>/, (_, figure) =>
        `${figure}<a href="${escape(product.image)}"><img class="wp-post-image" src="${escape(product.image)}" alt="${escape(product.title)}" decoding="async" fetchpriority="high"></a>`);
    }
    return result;
  }
  return publishedPage(product.title, product.description, `<main class="sw-wrap sw-product-feature">
  <a class="sw-text-link" href="/shop/">Back to catalogue</a>
  <div class="sw-product-feature-layout">
    <figure class="sw-product-feature-image"><img src="${escape(product.image)}" alt="${escape(product.title)}" fetchpriority="high" decoding="async"></figure>
    <div class="sw-product-feature-copy">
      <h1>${escape(product.title)}</h1>
      <p><a href="/product-category/${product.category}/">${escape(categories.get(product.category))}</a>${product.sku ? ` · ${escape(product.sku)}` : ''}</p>
      ${product.description.trim() ? paragraph(product.description) : ''}
      <p>Ask us about available sizes, finishes and customization for your space.</p>
      <a class="sw-gallery-link" href="${enquiry(product)}" target="_blank" rel="noopener noreferrer">Enquire on WhatsApp <span aria-hidden="true">&#8599;</span></a>
    </div>
  </div>
</main>`);
}

function card(product, existing = '') {
  const portrait = existing.includes('sw-signature-card-portrait');
  const detail = existing.match(/<img class="sw-signature-detail"[^>]*>/)?.[0] || '';
  return `<a class="sw-signature-card${portrait ? ' sw-signature-card-portrait' : ''}" href="${url(product)}">
    <div class="sw-signature-images"><img src="${escape(product.image)}" alt="" loading="lazy" decoding="async">${detail}</div>
    <h3>${escape(product.title)}</h3><span class="sw-signature-action">View piece <span aria-hidden="true">&#8599;</span></span>
  </a>`;
}

function listPath(base, page) {
  return page === 1 ? base : `${base}page/${page}/`;
}

function cataloguePage(base, label, items, selected) {
  const pages = Math.max(1, Math.ceil(items.length / chunkSize));
  const links = [['/shop/', 'All products'], ...[...categories]
    .filter(([slug]) => !slug.includes('/') || selected?.startsWith('sculptures'))
    .map(([slug, name]) => [`/product-category/${slug}/`, name])];
  const navigation = links.map(([href, name]) =>
    `<a class="sw-text-link" href="${href}"${href === base ? ' aria-current="page"' : ''}>${escape(name)}</a>`).join('\n');
  for (let page = 1; page <= pages; page++) {
    const cards = items.slice((page - 1) * chunkSize, page * chunkSize).map(product => card(product));
    const controls = [
      page > 1 ? `<a class="sw-gallery-link" rel="prev" href="${listPath(base, page - 1)}">Previous page</a>` : '',
      page < pages ? `<a class="sw-gallery-link" rel="next" href="${listPath(base, page + 1)}">Next page</a>` : '',
    ].filter(Boolean);
    write(listPath(base, page).slice(1) + 'index.html', publishedPage(label, `Browse ${label.toLowerCase()} from Slatt Ward.`, `<main class="sw-wrap sw-product-feature">
  <h1>${escape(label)}</h1>
  <nav class="sw-catalogue-links" aria-label="Catalogue categories">${navigation}</nav>
  ${cards.length ? `<div class="sw-signature-grid">${cards.join('\n')}</div>` : '<p>No pieces are currently listed in this category.</p>'}
  ${controls.length ? `<nav class="sw-gallery-actions sw-catalogue-links" aria-label="Product Pagination">${controls.join('\n')}</nav>` : ''}
</main>`));
  }
}

function build() {
  const products = readProducts();
  const visible = new Set(products.map(product => product.slug));
  const originalCards = new Map([...homepage.matchAll(/<a class="sw-signature-card[^"]*" href="\/product\/([^/]+)\/">[\s\S]*?<\/a>/g)]
    .map(match => [match[1], match[0]]));
  const featured = products.filter(product => product.signature != null)
    .sort((first, second) => first.signature - second.signature).slice(0, 3);
  // Validate all product records before cleaning the isolated publish output.
  if (path.basename(output) !== '_site' || path.dirname(output) !== path.resolve(root)) throw new Error('Unexpected build output path.');
  if (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink()) throw new Error('The publish folder must not be a symlink.');
  fs.rmSync(output, { recursive: true, force: true });
  fs.mkdirSync(output);
  const copy = name => fs.cpSync(path.join(root, name), path.join(output, name), {
    recursive: true,
    filter: file => !/[/\\](?:homepage-)?preview\.html$/.test(file),
  });
  for (const name of fs.readdirSync(root)) {
    if (/\.(?:css|js|svg|png|xml)$/.test(name) || name === 'arabic-translations.json') copy(name);
  }
  for (const directory of ['admin', 'about-us', 'cart', 'contact-us', 'privacy-policy', 'refund_returns', 'terms-and-conditions', 'wishlist', 'wp-content', 'wp-includes']) {
    copy(directory);
  }
  write('admin/product-thumbnails.json', JSON.stringify(productThumbnails(content)) + '\n');
  write('product-category/painting/index.html', fs.readFileSync(path.join(root, 'product-category/painting/index.html')));
  const priorFeatured = /<section class="sw-wrap sw-signature" id="selected"[\s\S]*?<\/section>/;
  if (!priorFeatured.test(homepage)) throw new Error('Signature section could not be found.');
  const finishedHome = homepage.replace(priorFeatured, () => `<section class="sw-wrap sw-signature" id="selected" aria-labelledby="signature-title">
    <h2 id="signature-title">Signature pieces</h2>
    ${featured.length ? `<div class="sw-signature-grid">${featured.map(product => card(product, originalCards.get(product.slug))).join('\n')}</div>` : '<a class="sw-text-link" href="/shop/">Browse the catalogue</a>'}
  </section>`);
  write('index.html', finishedHome.replace('</head>', '<script src="/admin/identity-callback.js"></script></head>'));
  write('slatt-catalogue.json', JSON.stringify(products.map(product => ({
    slug: product.slug, name: product.title, image: product.image, category: categories.get(product.category),
  }))) + '\n');
  for (const product of products) {
    const legacyFile = path.join(root, 'product', product.slug, 'index.html');
    const legacy = fs.existsSync(legacyFile) ? fs.readFileSync(legacyFile, 'utf8') : '';
    const html = productPage(product, legacy).replace(/href="\/product\/([a-z0-9-]+)\/"/g, (match, slug) =>
      !visible.has(slug) ? 'href="/shop/" data-retired-product' : match);
    write(url(product).slice(1) + 'index.html', html);
  }
  cataloguePage('/shop/', 'All products', products);
  for (const [slug, label] of categories) {
    cataloguePage(`/product-category/${slug}/`, label, products.filter(product =>
      product.category === slug || product.category.startsWith(slug + '/')), slug);
  }
  console.log(`Published build prepared for ${products.length} products.`);
}

build();
