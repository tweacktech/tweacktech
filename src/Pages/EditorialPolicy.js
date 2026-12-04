import React from 'react';
import { Link } from 'react-router-dom';
import PolicyLayout, { Bullets, Callout, Section } from '../Component/PolicyLayout';
import { SITE } from '../lib/seo';
import schema from '../lib/schema';

const EditorialPolicy = () => (
  <PolicyLayout
    eyebrow="Editorial standards"
    title="Editorial policy"
    description="How TweackTech writes, reviews, updates and corrects its courses and blog articles, including our use of AI tools and our advertising independence."
    url="/editorial-policy"
    updated="2 December 2026"
    intro="TweackTech publishes course material and technical articles that people use to make learning and career decisions. This policy explains who writes them, how they are checked, and how mistakes are corrected."
    graph={[
      schema.breadcrumbGraph(
        [
          { name: 'Home', path: '/' },
          { name: 'Editorial policy', path: '/editorial-policy' },
        ],
        SITE.origin,
      ),
    ]}
  >
    <Section title="Who is responsible">
      <p>
        TweackTech is edited by <strong>Meyor Dari</strong>, Full-Stack Engineer and Curriculum
        Lead, based in Lagos, Nigeria. Course outlines, assessments and blog articles are produced
        by the curriculum team and reviewed before publication. Every article and course carries a
        named author or reviewer and a published or updated date.
      </p>
      <p>
        You can reach the editorial team at{' '}
        <a href="mailto:tweackchech@gmail.com" className="font-semibold text-red-600 hover:underline">
          tweackchech@gmail.com
        </a>
        . Corrections sent there are read by a person, not an autoresponder.
      </p>
    </Section>

    <Section title="How courses are written and reviewed">
      <Bullets
        items={[
          ['Specification first.', 'Each course starts with a written spec: audience, prerequisites, outcomes, module order, lesson guides and a ten-question quiz per module.'],
          ['Every lesson is complete.', 'A lesson must include an objective, a written guide, a worked example, common mistakes and a practice task before it is published.'],
          ['Code is run.', 'Examples are executed in the Code Playground or a local environment before publication; expected output is included in the lesson.'],
          ['Assessment is checked.', 'Each quiz question has one defensible answer and an explanation. A course cannot publish with fewer than ten questions per module.'],
          ['Syllabus is public.', 'Outcomes, module list, pass mark, retake policy and certificate criteria are published before enrolment.'],
        ]}
      />
    </Section>

    <Section title="How blog articles are produced">
      <p>
        Articles are commissioned against a real learner question: a tutorial, a career decision, a
        tool comparison or a roadmap. Each article must have a clear reader, a specific promise and
        worked examples or concrete steps. We do not publish listicles padded for word count, and
        we do not invent statistics, salaries or placement rates.
      </p>
      <Bullets
        items={[
          'Claims about tools, versions or prices are checked against the vendor’s documentation at the time of writing.',
          'Code snippets are run before publication where the article depends on them.',
          'External links point to primary sources: official documentation, specifications or original research.',
          'Every article shows an estimated reading time and word count so readers can judge the commitment.',
        ]}
      />
    </Section>

    <Section title="Use of AI tools">
      <p>
        We use AI assistants for drafting, outlining and copy-editing, the same way we use linters
        and spell-checkers. AI output is never published unreviewed. A human editor is responsible
        for the technical accuracy of every lesson and article, and for the final wording.
      </p>
      <p>
        We do not use AI to fabricate quotes, case studies, learner testimonials or credentials. If
        an article includes a personal story or a named learner, that person exists and consented to
        its publication.
      </p>
    </Section>

    <Section title="Corrections and updates">
      <Bullets
        items={[
          ['Technical errors.', 'Corrected as soon as they are confirmed, with the update date changed. Material corrections are noted at the foot of the article.'],
          ['Broken examples.', 'Code samples that no longer run are fixed or the article is marked as covering an older version.'],
          ['Factual complaints.', 'We aim to acknowledge a correction request within three working days and to publish a correction within seven.'],
          ['Removals.', 'Content is removed only when it is unsafe, unlawful or so outdated that correcting it would mislead. Removed URLs return a clear notice rather than a silent redirect.'],
        ]}
      />
    </Section>

    <Section title="Advertising and independence">
      <p>
        TweackTech is funded by course fees and advertising. Advertisements are supplied by Google
        AdSense and are visually separated from editorial content. Advertisers cannot buy a place in
        a course, a lesson, a ranking or a recommendation, and we do not publish sponsored articles
        without a clear label.
      </p>
      <p>
        Course order in the catalogue reflects curriculum structure, not payment. Where we link to a
        third-party product, we say so when the link is an affiliate link; we do not currently use
        affiliate links in lessons.
      </p>
    </Section>

    <Callout title="Report an error">
      <p>
        Email{' '}
        <a href="mailto:tweackchech@gmail.com" className="font-semibold text-red-600 hover:underline">
          tweackchech@gmail.com
        </a>{' '}
        with the page URL, what is wrong and, if possible, a source. You can also use the{' '}
        <Link to="/contact" className="font-semibold text-red-600 hover:underline">
          contact form
        </Link>
        . We will tell you what we changed.
      </p>
    </Callout>
  </PolicyLayout>
);

export default EditorialPolicy;
