/**
 * Level-specific cover images for the tiered language courses.
 *
 * Beginner covers are light and focused on learning, intermediate covers show
 * working environments, and advanced covers use infrastructure and systems
 * imagery. Every URL is a distinct Unsplash photo.
 */

const image = (id) =>
  `https://images.unsplash.com/photo-${id}?w=1200&auto=format&fit=crop`;

const TIERED_COURSE_IMAGES = {
  'php-beginner': image('1498050108023-c5249f4df085'),
  'php-intermediate': image('1517694712202-14dd9538aa97'),
  'php-advanced': image('1558494949-ef010cbdcc31'),
  'python-backend-beginner': image('1526379095098-d400fd0bf935'),
  'python-backend-intermediate': image('1519389950473-47ba0277781c'),
  'python-backend-advanced': image('1526374965328-7f61d4dc18c5'),
  'nodejs-backend-beginner': image('1517180102446-f3ece451e9d8'),
  'nodejs-backend-intermediate': image('1504384308090-c894fdcc538d'),
  'nodejs-backend-advanced': image('1461749280684-dccba630e2f6'),
  'sql-beginner': image('1551288049-bebda4e38f71'),
  'sql-intermediate': image('1544383835-bda2bc66a55d'),
  'sql-advanced': image('1518770660439-4636190af475'),
  'mysql-beginner': image('1499750310107-5fef28a66643'),
  'mysql-intermediate': image('1555066931-4365d14bab8c'),
  'mysql-advanced': image('1550751827-4bd374c3f58b'),
};

// Used by the tier seeder so a re-seed keeps the same per-level covers.
const TIER_THUMBNAILS = {
  PHP: {
    Beginner: TIERED_COURSE_IMAGES['php-beginner'],
    Intermediate: TIERED_COURSE_IMAGES['php-intermediate'],
    Advanced: TIERED_COURSE_IMAGES['php-advanced'],
  },
  Python: {
    Beginner: TIERED_COURSE_IMAGES['python-backend-beginner'],
    Intermediate: TIERED_COURSE_IMAGES['python-backend-intermediate'],
    Advanced: TIERED_COURSE_IMAGES['python-backend-advanced'],
  },
  Node: {
    Beginner: TIERED_COURSE_IMAGES['nodejs-backend-beginner'],
    Intermediate: TIERED_COURSE_IMAGES['nodejs-backend-intermediate'],
    Advanced: TIERED_COURSE_IMAGES['nodejs-backend-advanced'],
  },
  SQL: {
    Beginner: TIERED_COURSE_IMAGES['sql-beginner'],
    Intermediate: TIERED_COURSE_IMAGES['sql-intermediate'],
    Advanced: TIERED_COURSE_IMAGES['sql-advanced'],
  },
  MySQL: {
    Beginner: TIERED_COURSE_IMAGES['mysql-beginner'],
    Intermediate: TIERED_COURSE_IMAGES['mysql-intermediate'],
    Advanced: TIERED_COURSE_IMAGES['mysql-advanced'],
  },
};

const tierThumbnail = (language, level) =>
  TIER_THUMBNAILS[language]?.[level] || TIER_THUMBNAILS[language]?.Beginner || '';

module.exports = { TIERED_COURSE_IMAGES, TIER_THUMBNAILS, tierThumbnail };
