import catalog from '../data/ide-seo.json';

const byId = Object.fromEntries(catalog.languages.map((language) => [language.id, language]));

export const ideHub = catalog.hub;
export const ideLanguages = catalog.languages;

export const getIdePage = (languageId) => {
  if (!languageId) return { ...catalog.hub, languageId: null };
  const language = byId[languageId];
  if (!language) return null;
  return { ...language, path: `/ide/${language.id}` };
};

/** SoftwareApplication + FAQ nodes for the IDE pages. */
export const ideGraph = (page, origin) => {
  const url = `${String(origin).replace(/\/$/, '')}${page.path}`;
  const nodes = [
    {
      '@type': 'SoftwareApplication',
      '@id': `${url}#app`,
      name: page.h1,
      applicationCategory: 'DeveloperApplication',
      applicationSubCategory: 'Online IDE',
      operatingSystem: 'Web',
      url,
      description: page.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: { '@id': `${String(origin).replace(/\/$/, '')}/#organization` },
    },
  ];
  if (page.faq?.length) {
    nodes.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      url,
      mainEntity: page.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    });
  }
  return nodes;
};
