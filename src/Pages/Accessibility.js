import React from 'react';
import { Link } from 'react-router-dom';
import PolicyLayout, { Bullets, Callout, Section } from '../Component/PolicyLayout';
import { SITE } from '../lib/seo';
import schema from '../lib/schema';

const Accessibility = () => (
  <PolicyLayout
    eyebrow="Accessibility"
    title="Accessibility statement"
    description="TweackTech's accessibility commitment: WCAG 2.2 AA target, the measures already in place, known limitations and how to report a barrier."
    url="/accessibility"
    updated="2 December 2026"
    intro="TweackTech is a learning platform. If the platform is hard to use, the learning stops. We aim to meet WCAG 2.2 Level AA and we publish what is done, what is not, and how to tell us."
    graph={[
      schema.breadcrumbGraph(
        [
          { name: 'Home', path: '/' },
          { name: 'Accessibility', path: '/accessibility' },
        ],
        SITE.origin,
      ),
    ]}
  >
    <Section title="Our target">
      <p>
        We design and test against the Web Content Accessibility Guidelines (WCAG) 2.2 Level AA.
        This is a target, not a claim of full conformance. Accessibility is checked on every
        frontend release, and this page is updated when the state of the platform changes.
      </p>
    </Section>

    <Section title="What is in place">
      <Bullets
        items={[
          ['Keyboard navigation.', 'Navigation, course player, quizzes and forms are usable without a mouse. Dialogs trap focus while open and return focus when closed.'],
          ['Visible focus.', 'Interactive elements show a focus ring; focus is never removed without a replacement.'],
          ['Semantic structure.', 'Pages use one main heading, landmark regions, labelled form fields and descriptive link text.'],
          ['Images and icons.', 'Content images have alt text. Decorative icons are hidden from assistive technology.'],
          ['Colour and contrast.', 'Text and interface colours are chosen for contrast, and colour is not the only way status is communicated.'],
          ['Motion.', 'Animations respect the operating system’s reduced-motion preference.'],
          ['Responsive layout.', 'Pages reflow on small screens and at 200% zoom without horizontal scrolling for body text.'],
          ['Readable content.', 'Lesson guides use plain language, short paragraphs and labelled code blocks.'],
        ]}
      />
    </Section>

    <Section title="Known limitations">
      <Bullets
        items={[
          ['Third-party code execution.', 'The IDE sends code to Judge0 for some languages. Its editor and output panels are third-party components and may not expose every shortcut to assistive technology.'],
          ['Embedded video.', 'Video lessons rely on the player provided by the video host. Captions depend on the source file we upload; not every older lesson has a caption track yet.'],
          ['User-generated content.', 'Talent profiles, job posts and forum-style content are written by users. We moderate reported content but cannot guarantee its structure.'],
          ['PDF downloads.', 'Some certificates and syllabi are generated as PDFs. The syllabus is also available as HTML, which is the accessible version.'],
        ]}
      />
    </Section>

    <Section title="How we test">
      <p>
        Each release is checked with automated tooling (Lighthouse and axe rules), keyboard-only
        navigation, browser zoom and a screen-reader spot check on the main learner journeys:
        registering, enrolling, reading a lesson, taking a quiz and verifying a certificate. These
        checks catch regressions; they are not a substitute for an independent audit.
      </p>
      <p>
        We have not yet commissioned a formal third-party WCAG audit. When we do, the report and our
        remediation plan will be linked from this page.
      </p>
    </Section>

    <Section title="Tell us about a barrier">
      <p>
        If something blocks you, email{' '}
        <a href="mailto:tweackchech@gmail.com" className="font-semibold text-red-600 hover:underline">
          tweackchech@gmail.com
        </a>{' '}
        with the page, what you were trying to do, the assistive technology or browser you use, and
        what happened. We aim to acknowledge accessibility reports within two working days and to
        provide a workaround or fix within ten working days for content we control.
      </p>
      <p>
        If you need a course in an alternative format — for example a lesson guide as plain text or a
        larger-print syllabus — ask and we will provide it.
      </p>
    </Section>

    <Section title="Related pages">
      <Bullets
        items={[
          [
            <Link key="privacy" to="/privacy" className="font-semibold text-red-600 hover:underline">
              Privacy policy
            </Link>,
            'What we collect and why.',
          ],
          [
            <Link key="terms" to="/terms" className="font-semibold text-red-600 hover:underline">
              Terms of service
            </Link>,
            'The agreement between you and TweackTech.',
          ],
          [
            <Link key="security" to="/security" className="font-semibold text-red-600 hover:underline">
              Security and disclosure
            </Link>,
            'How to report a security issue.',
          ],
        ]}
      />
    </Section>

    <Callout title="A note on honesty">
      <p>
        Many websites claim “WCAG AA compliant” without evidence. We would rather state our target,
        list the gaps and give you a route to complain. If we fix a gap described here, we remove it
        from the list and update the review date.
      </p>
    </Callout>
  </PolicyLayout>
);

export default Accessibility;
