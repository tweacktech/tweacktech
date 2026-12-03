import { getIdePage, ideGraph, ideHub, ideLanguages } from './ideCatalog';

describe('IDE SEO catalog', () => {
  it('has a hub and a page for every advertised language', () => {
    expect(ideHub.path).toBe('/ide');
    expect(ideLanguages.length).toBe(18);
    ideLanguages.forEach((language) => {
      expect(language).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          label: expect.any(String),
          h1: expect.any(String),
          title: expect.any(String),
          description: expect.any(String),
          keywords: expect.any(String),
          intro: expect.any(String),
        }),
      );
      expect(language.points.length).toBeGreaterThanOrEqual(3);
      expect(language.faq.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('resolves pages by language and rejects unknown ones', () => {
    expect(getIdePage('python').path).toBe('/ide/python');
    expect(getIdePage().path).toBe('/ide');
    expect(getIdePage('cobol')).toBeNull();
  });

  it('builds SoftwareApplication and FAQ structured data', () => {
    const nodes = ideGraph(getIdePage('rust'), 'https://tweacktech.vercel.app');
    expect(nodes[0]['@type']).toBe('SoftwareApplication');
    expect(nodes[0].offers.price).toBe('0');
    expect(nodes[1]['@type']).toBe('FAQPage');
    expect(nodes[1].mainEntity.length).toBeGreaterThanOrEqual(2);
    expect(nodes[1].mainEntity[0].name).toBeTruthy();
  });
});
