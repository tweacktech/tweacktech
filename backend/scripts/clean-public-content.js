/* eslint-disable no-console */
/**
 * Re-runnable public-facing cleanups that do not remove courses, jobs or
 * testimonials:
 *  - give each tiered course a distinct level-specific cover image
 *  - replace the placeholder "Hack Developer" identity with a real editorial
 *    byline and talent profile
 *  - remove the bionic-hands article that republishes someone else's reporting
 *
 * Run: npm run clean:public-content
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { PrismaClient } = require('@prisma/client');
const { TIERED_COURSE_IMAGES } = require('./lib/course-images');

const prisma = new PrismaClient();

const BIONIC_SLUG = 'the-next-generation-of-bionic-hands-is-here-and-they-can-feel';

async function main() {
  let images = 0;
  for (const [slug, thumbnail] of Object.entries(TIERED_COURSE_IMAGES)) {
    const result = await prisma.course.updateMany({ where: { slug }, data: { thumbnail } });
    images += result.count;
  }
  console.log(`Updated tiered course covers: ${images}`);

  const author = await prisma.user.findUnique({
    where: { email: 'instructor@tweacktech.com' },
    select: { id: true },
  });
  if (author) {
    await prisma.user.update({
      where: { id: author.id },
      data: {
        firstName: 'Meyor',
        lastName: 'Dari',
        bio: 'Full-stack engineer and curriculum lead at TweackTech. I write practical guides for developers learning React, Node.js and backend engineering.',
        location: 'Lagos, Nigeria',
        availability: 'Available',
      },
    });
    await prisma.talentProfile.upsert({
      where: { userId: author.id },
      update: {
        headline: 'Full-Stack Engineer & Curriculum Lead',
        bio: 'I build and teach backend systems, write the guides behind the TweackTech courses, and review real code with learners.',
        skills: ['Node.js', 'React', 'TypeScript', 'PostgreSQL', 'Technical Writing'],
        experienceYears: 8,
        availability: 'Available',
        location: 'Lagos, Nigeria',
        isPublished: true,
        isFeatured: true,
      },
      create: {
        userId: author.id,
        headline: 'Full-Stack Engineer & Curriculum Lead',
        bio: 'I build and teach backend systems and write the guides behind the TweackTech courses.',
        skills: ['Node.js', 'React', 'TypeScript', 'PostgreSQL'],
        experienceYears: 8,
        availability: 'Available',
        location: 'Lagos, Nigeria',
        isPublished: true,
        isFeatured: true,
      },
    });
    console.log('Updated the public author identity and talent profile.');
  }

  // The seeded "John Instructor" profile reads as placeholder data.
  const placeholder = await prisma.user.findUnique({
    where: { email: 'staff@tweacktech.com' },
    select: { id: true },
  });
  if (placeholder) {
    const hidden = await prisma.talentProfile.updateMany({
      where: { userId: placeholder.id, isPublished: true },
      data: { isPublished: false, isFeatured: false },
    });
    await prisma.mentorProfile.updateMany({
      where: { userId: placeholder.id, isPublished: true },
      data: { isPublished: false, isFeatured: false },
    });
    console.log(`Hid placeholder profiles: ${hidden.count}`);
  }

  const removed = await prisma.blogPost.deleteMany({ where: { slug: BIONIC_SLUG } });
  console.log(`Removed republished article: ${removed.count}`);

  console.log(`Published posts remaining: ${await prisma.blogPost.count({ where: { isPublished: true } })}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
