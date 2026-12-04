import schema from './schema';

describe('schema.org builders', () => {
  const course = {
    id: 'course-1',
    title: 'React Development',
    slug: 'react-development',
    shortDescription: 'Build production React applications.',
    description: '<p>Learn React from the ground up.</p>',
    type: 'PAID',
    price: 99,
    currency: 'USD',
    level: 'Beginner',
    duration: '8 weeks',
    thumbnail: '/cover.png',
    outcomes: JSON.stringify(['Build components', 'Manage state']),
    requirements: '["JavaScript basics"]',
    enrollmentLocked: false,
    instructor: { firstName: 'Meyor', lastName: 'Dari' },
  };

  it('converts a course duration to an ISO workload', () => {
    expect(schema.workloadToIso('8 weeks')).toBe('P8W');
    expect(schema.workloadToIso('12 hours')).toBe('PT12H');
    expect(schema.workloadToIso('self paced')).toBeUndefined();
  });

  it('uses the active discount price and falls back to the list price', () => {
    expect(schema.effectivePrice(course)).toBe(99);
    expect(
      schema.effectivePrice({
        ...course,
        discountPrice: 49,
        discountStart: new Date(Date.now() - 1000).toISOString(),
        discountEnd: new Date(Date.now() + 100000).toISOString(),
      }),
    ).toBe(49);
    expect(schema.effectivePrice({ ...course, type: 'FREE' })).toBe(0);
  });

  it('emits a Course, Offer, CourseInstance and breadcrumb graph', () => {
    const graph = schema.courseGraph(course);
    const node = graph.find((item) => item['@type'] === 'Course');
    expect(node).toBeTruthy();
    expect(node.name).toBe('React Development');
    expect(node.offers.price).toBe('99.00');
    expect(node.offers.priceCurrency).toBe('USD');
    expect(node.hasCourseInstance.courseMode).toBe('online');
    expect(node.hasCourseInstance.courseWorkload).toBe('P8W');
    expect(node.teaches).toEqual(['Build components', 'Manage state']);
    expect(node.educationalCredentialAwarded).toContain('certificate');
    expect(graph.some((item) => item['@type'] === 'BreadcrumbList')).toBe(true);
  });

  it('marks a locked course as sold out', () => {
    const node = schema
      .courseGraph({ ...course, enrollmentLocked: true })
      .find((item) => item['@type'] === 'Course');
    expect(node.offers.availability).toBe('https://schema.org/SoldOut');
  });

  it('builds FAQ and credential nodes', () => {
    const faq = schema.faqGraph([{ question: 'Is it verified?', answer: 'Yes.' }], '/recognition');
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity[0].acceptedAnswer.text).toBe('Yes.');

    const credential = schema
      .credentialGraph({
        certificateCode: 'TT-TEST',
        issuedAt: '2026-12-02T00:00:00.000Z',
        quizAverage: 92,
        course: {
          title: 'React Development',
          level: 'Beginner',
          outcomes: JSON.stringify(['Build components']),
        },
        user: { firstName: 'Ada', lastName: 'Lovelace' },
      })
      .find((item) => item['@type'] === 'EducationalOccupationalCredential');
    expect(credential.about.name).toBe('Ada Lovelace');
    expect(credential.competencyRequired).toEqual(['Build components']);
    expect(credential.assesses).toContain('92%');
  });
});
