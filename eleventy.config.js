import { versionFiles } from './version-files.js';

/* Eleventy assembles the pages in src/ from shared layouts and partials, and copies the static files as they are.
   The result in _site/ is plain HTML, CSS and JavaScript: no framework code reaches the browser. */
export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy('src/css');
  eleventyConfig.addPassthroughCopy('src/js');
  eleventyConfig.addPassthroughCopy('src/assets');
  eleventyConfig.addPassthroughCopy('src/favicon.ico');

  /* only for the published build: the local server never caches, and serves these files straight from src/ */
  eleventyConfig.on('eleventy.after', ({ directories, runMode }) => {
    if (runMode === 'build') versionFiles(directories.output);
  });

  return {
    dir: { input: 'src', output: '_site' },
    templateFormats: ['njk'],
  };
}
