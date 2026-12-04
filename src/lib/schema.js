/**
 * schema.org builders shared by the React app and scripts/prerender-meta.js.
 *
 * This file is CommonJS on purpose: the prerender script runs in plain Node,
 * while webpack still resolves the default import in the app. Keeping one copy
 * means the static HTML and the client-rendered head cannot drift apart.
 */

const DEFAULT_ORIGIN = 'https://tweacktech.vercel.app';

const absolute = (path, origin = DEFAULT_ORIGIN) => {
  if (!path) return origin;
  if (/^https?:\/\//i.test(path)) return path;
  return `${String(origin).replace(/\/$/, '')}/${String(path).replace(/^\//, '')}`;
};

/** Course JSON columns are arrays written as JSON strings, but seed data varies. */
const parseList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    if (typeof parsed === 'string') return [parsed];
    return [];
  } catch {
    return value
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
};

/** Convert "8 weeks" / "12 hours" into the ISO 8601 value CourseInstance wants. */
const workloadToIso = (duration) => {
  const match = String(duration || '').match(/(\d+(?:\.\d+)?)\s*(week|day|hour|month)/i);
  if (!match) return undefined;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const value = Number.isInteger(amount) ? String(amount) : amount.toFixed(1);
  if (unit === 'week') return `P${value}W`;
  if (unit === 'day') return `P${value}D`;
  if (unit === 'month') return `P${value}M`;
  return `PT${value}H`;
};

const effectivePrice = (course) => {
  if (!course) return 0;
  if (course.type === 'FREE') return 0;
  const price = Number(course.price || 0);
  const discount = Number(course.discountPrice || 0);
  const now = Date.now();
  const starts = course.discountStart ? new Date(course.discountStart).getTime() : null;
  const ends = course.discountEnd ? new Date(course.discountEnd).getTime() : null;
  const active =
    discount > 0 &&
    discount < price &&
    (!starts || starts <= now) &&
    (!ends || ends >= now);
  return active ? discount : price;
};

const courseUrl = (course, origin = DEFAULT_ORIGIN) =>
  absolute(`/courses/${course.id || course.slug}`, origin);

/**
 * Course rich result: the node Google reads to show course cards, plus the
 * offer and the online course instance. Only real fields are emitted.
 */
const courseGraph = (course, origin = DEFAULT_ORIGIN) => {
  if (!course) return [];
  const url = courseUrl(course, origin);
  const outcomes = parseList(course.outcomes);
  const requirements = parseList(course.requirements);
  const price = effectivePrice(course);
  const instructorName = course.instructor
    ? [course.instructor.firstName, course.instructor.lastName].filter(Boolean).join(' ').trim()
    : '';

  const node = {
    '@type': 'Course',
    '@id': `${url}#course`,
    name: course.title,
    description:
      course.shortDescription ||
      String(course.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() ||
      `${course.title} at TweackTech.`,
    url,
    inLanguage: 'en',
    educationalLevel: course.level || 'Beginner',
    provider: { '@id': `${origin}/#organization` },
    offers: {
      '@type': 'Offer',
      url,
      price: price.toFixed(2),
      priceCurrency: course.currency || 'USD',
      availability: course.enrollmentLocked
        ? 'https://schema.org/SoldOut'
        : 'https://schema.org/InStock',
      category: price > 0 ? 'Paid' : 'Free',
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      ...(workloadToIso(course.duration) ? { courseWorkload: workloadToIso(course.duration) } : {}),
      ...(instructorName ? { instructor: { '@type': 'Person', name: instructorName } } : {}),
    },
    ...(outcomes.length ? { teaches: outcomes } : {}),
    ...(requirements.length ? { coursePrerequisites: requirements } : {}),
    educationalCredentialAwarded: `${course.title} certificate`,
    ...(course.thumbnail ? { image: absolute(course.thumbnail, origin) } : {}),
  };

  return [node, breadcrumbGraph([
    { name: 'Home', path: '/' },
    { name: 'Courses', path: '/courses' },
    { name: course.title, path: `/courses/${course.id || course.slug}` },
  ], origin)];
};

const breadcrumbGraph = (items, origin = DEFAULT_ORIGIN) => ({
  '@type': 'BreadcrumbList',
  '@id': `${absolute(items[items.length - 1]?.path || '/', origin)}#breadcrumbs`,
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: absolute(item.path, origin),
  })),
});

/** FAQ rich result for trust and recognition pages. */
const faqGraph = (items, pagePath = '/', origin = DEFAULT_ORIGIN) => ({
  '@type': 'FAQPage',
  '@id': `${absolute(pagePath, origin)}#faq`,
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
});

/**
 * A verifiable credential node for the public verification page. This is the
 * human-readable counterpart to /api/certificates/:code/credential.
 */
const credentialGraph = (certificate, origin = DEFAULT_ORIGIN) => {
  if (!certificate) return [];
  const code = certificate.certificateCode;
  const url = absolute(`/verify/${code}`, origin);
  const recipient = [certificate.user?.firstName, certificate.user?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  const course = certificate.course || {};
  const skills = parseList(course.outcomes);

  return [
    {
      '@type': 'EducationalOccupationalCredential',
      '@id': `${url}#credential`,
      name: `${course.title || 'TweackTech course'} certificate`,
      description: `A verified TweackTech certificate for completing ${course.title || 'a course'} and passing every module quiz.`,
      credentialCategory: 'certificate',
      url,
      dateCreated: certificate.issuedAt,
      recognizedBy: { '@id': `${origin}/#organization` },
      ...(recipient ? { about: { '@type': 'Person', name: recipient } } : {}),
      ...(skills.length ? { competencyRequired: skills } : {}),
      ...(certificate.quizAverage != null
        ? {
            educationalLevel: course.level || 'All levels',
            assesses: `${course.title || 'Course'} module quizzes, ${certificate.quizAverage}% average`,
          }
        : { educationalLevel: course.level || 'All levels' }),
    },
    breadcrumbGraph(
      [
        { name: 'Home', path: '/' },
        { name: 'Verify a certificate', path: `/verify/${code}` },
      ],
      origin,
    ),
  ];
};

module.exports = {
  DEFAULT_ORIGIN,
  absolute,
  breadcrumbGraph,
  courseGraph,
  credentialGraph,
  effectivePrice,
  faqGraph,
  parseList,
  workloadToIso,
};
