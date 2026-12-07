import fs from 'node:fs';
import path from 'node:path';

export function productThumbnails(folder) {
  const entries = fs.readdirSync(folder)
    .filter(name => /^[a-z0-9][a-z0-9-]*\.json$/.test(name))
    .map(name => {
      const { image } = JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'));
      const source = typeof image === 'string' ? '/' + image.replace(/^\/+/, '') : '';
      return [name.slice(0, -5), source];
    })
    .filter(([, source]) => source.startsWith('/wp-content/uploads/'));

  return Object.fromEntries(entries);
}
