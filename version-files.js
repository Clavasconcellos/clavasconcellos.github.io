/* Adds a version to every link to a stylesheet, script or asset in the built site, such as /css/base.css?v=1a2b3c4d.
   GitHub Pages lets browsers keep files for ten minutes, so after a release a visitor could get a new page with old
   styles. The version comes from the content: a changed file gets a new address, an unchanged one stays cached. */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const hash = (...contents) => {
  const sum = createHash('sha256');
  contents.forEach((content) => sum.update(content));
  return sum.digest('hex').slice(0, 8);
};

export function versionFiles(site) {
  const files = readdirSync(site, { recursive: true })
    .map((name) => join(site, name))
    .sort();
  const withExtension = (...extensions) => files.filter((file) => extensions.includes(extname(file)));

  const assetVersions = new Map();
  const versionAssets = (text) =>
    text.replace(/(["'(,\s])(\/assets\/[\w./-]+\.\w+)(?=["'),#\s])/g, (match, before, url) => {
      const file = join(site, url);
      if (!existsSync(file)) return match;
      if (!assetVersions.has(url)) assetVersions.set(url, hash(readFileSync(file)));
      return `${before}${url}?v=${assetVersions.get(url)}`;
    });

  /* a clip's video address is put together in js/clips.js, so the page carries one version for all its formats */
  const versionClips = (html) =>
    html.replace(/data-clip="([\w-]+)"/g, (match, name) => {
      const videos = ['.webm', '.mp4', '-dark.webm', '-dark.mp4']
        .map((ending) => join(site, 'assets', name + ending))
        .filter((file) => existsSync(file));
      return `${match} data-version="${hash(...videos.map((file) => readFileSync(file)))}"`;
    });

  /* styles and scripts depend on each other, so they share one version and always change together */
  withExtension('.css').forEach((file) => {
    const css = readFileSync(file, 'utf8').replaceAll("url('../assets/", "url('/assets/");
    writeFileSync(file, versionAssets(css));
  });
  const code = withExtension('.css', '.js');
  const codeVersion = hash(...code.map((file) => readFileSync(file)));

  withExtension('.js').forEach((file) => {
    const js = readFileSync(file, 'utf8');
    writeFileSync(file, js.replace(/(from '\.[\w./-]+\.js)'/g, `$1?v=${codeVersion}'`));
  });
  withExtension('.html').forEach((file) => {
    const html = readFileSync(file, 'utf8').replace(/"(\/(?:css|js)\/[\w./-]+)"/g, `"$1?v=${codeVersion}"`);
    writeFileSync(file, versionClips(versionAssets(html)));
  });
}
