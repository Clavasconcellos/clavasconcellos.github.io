/* Site-wide data, available in every template. */
export default {
  url: 'https://clavasconcellos.github.io',
  /* defaults for the description and link preview; a page can set its own in its front matter */
  description: 'Portfólio de Clarissa Pilla Vasconcellos, Product Designer em Porto Alegre, Brasil.',
  ogImage: 'og-image.jpg',
  ogAlt: 'Clarissa Pilla Vasconcellos, Product Designer',
  /* the case studies, in order: header menu, footer list and the link to the next case. `key` is the name in i18n/pt.js */
  cases: [
    { route: '3tentos', name: '3tentos' },
    { route: 'bestegg', name: 'Best Egg App', key: 'beName' },
    { route: 'tentoscap', name: 'TentosCap' },
    { route: 'foca', name: 'Foca no Concurso (Focus on the Exam)', key: 'fnc' },
  ],
  /* link on the right of the footer, by page: which case it opens and the small label above its name */
  forward: {
    home: { to: 0, label: 'First case', key: 'firstCase' },
    resume: { to: 0, label: 'First case', key: 'firstCase' },
    '3tentos': { to: 1, label: 'Next case', key: 'nextCase' },
    bestegg: { to: 2, label: 'Next case', key: 'nextCase' },
    tentoscap: { to: 3, label: 'Next case', key: 'nextCase' },
    foca: { to: 0, label: 'Back to the first case', key: 'backFirst' },
  },
  /* Figma profile shown next to LinkedIn in the footer. */
  figmaUrl: 'https://www.figma.com/@clavasconcellos',
  /* every page except home, by its address: used to redirect the old /#3tentos style links */
  routes: ['resume', '3tentos', 'bestegg', 'tentoscap', 'foca'],
  /* Google Analytics 4 measurement ID (G-XXXXXXXXXX). Empty = no tracking code on the site.
     Only added to the published build, so local previews (npm start) are never counted. */
  gaId: 'G-XG26SM4VR0',
  production: process.env.ELEVENTY_RUN_MODE === 'build',
};
