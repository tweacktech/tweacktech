import React from 'react';
import { Link } from 'react-router-dom';
import PolicyLayout, { Bullets, Callout, Section } from '../Component/PolicyLayout';
import { SITE } from '../lib/seo';
import schema from '../lib/schema';

const Security = () => (
  <PolicyLayout
    eyebrow="Security"
    title="Security and responsible disclosure"
    description="How to report a security vulnerability in TweackTech, what is in scope, our response times, and the safe-harbour terms for good-faith research."
    url="/security"
    updated="2 December 2026"
    intro="TweackTech holds learner accounts, course progress and payment references. If you find a security weakness, we want to hear about it before anyone else does."
    graph={[
      schema.breadcrumbGraph(
        [
          { name: 'Home', path: '/' },
          { name: 'Security', path: '/security' },
        ],
        SITE.origin,
      ),
    ]}
  >
    <Section title="Report a vulnerability">
      <p>
        Email{' '}
        <a href="mailto:tweackchech@gmail.com" className="font-semibold text-red-600 hover:underline">
          tweackchech@gmail.com
        </a>{' '}
        with the subject line <span className="font-mono">SECURITY</span>. If you prefer a
        machine-readable contact, our{' '}
        <a href="/.well-known/security.txt" className="font-semibold text-red-600 hover:underline">
          security.txt
        </a>{' '}
        lists the same address.
      </p>
      <p>Please include:</p>
      <Bullets
        items={[
          'The URL or component affected and the environment (production, staging, local).',
          'A short description of the issue and its impact.',
          'Clear reproduction steps, with a proof-of-concept request or screenshot where possible.',
          'Whether the issue exposes personal data, and which accounts or records you touched.',
          'A contact address and whether you want to be credited.',
        ]}
      />
    </Section>

    <Section title="What to expect from us">
      <Bullets
        items={[
          ['Acknowledgement within 2 working days.', 'A person reads the report and confirms receipt.'],
          ['Triage within 5 working days.', 'We tell you whether we can reproduce the issue and our initial severity assessment.'],
          ['Fix or mitigation plan within 30 days.', 'Critical issues are prioritised immediately; lower-severity issues are scheduled and you are told the timeline.'],
          ['Credit.', 'We will name you on this page if you want credit, unless you prefer to stay anonymous.'],
        ]}
      />
    </Section>

    <Section title="Safe harbour">
      <p>
        We will not pursue legal action or ask a provider to suspend your account for research that
        follows these rules:
      </p>
      <Bullets
        items={[
          'Test only against accounts you own or have explicit permission to use.',
          'Do not access, modify, download or retain another person’s data. If you encounter personal data, stop and report it.',
          'Do not degrade the service: no denial-of-service, load testing, spam or automated brute force.',
          'Do not use social engineering against TweackTech staff or learners.',
          'Give us reasonable time to fix the issue before publishing details.',
          'Do not exploit a finding beyond the minimum needed to demonstrate it.',
        ]}
      />
    </Section>

    <Section title="Scope">
      <Bullets
        items={[
          ['In scope.', 'tweacktech.vercel.app, the API at tweacktech-api.vercel.app, authentication, enrolment and payment-verification flows, certificate verification, file uploads and authorization boundaries between learners, staff and admins.'],
          ['Out of scope.', 'Missing security headers without a demonstrated impact, automated scanner output without a working proof of concept, rate-limit reports without evidence of abuse, and issues in third-party services we do not control (Google, Paystack, Cloudinary, Judge0).'],
          ['No bounty.', 'We do not currently run a paid bug-bounty programme. We will credit good-faith reports and, where appropriate, offer a written reference.'],
        ]}
      />
    </Section>

    <Section title="How we protect learner data">
      <Bullets
        items={[
          'Passwords are stored as bcrypt hashes, never in plain text.',
          'Authentication uses short-lived access tokens with refresh-token rotation.',
          'Paid lesson content is never included in public HTML or the sitemap; access is checked on the server for every request.',
          'Payment card data is handled by Paystack. TweackTech stores payment references and verification status, not card numbers.',
          'Administrative actions are permission-gated and recorded in an activity log.',
          'The public site sends a Content-Security-Policy and other hardening headers; reports are monitored on every release.',
        ]}
      />
    </Section>

    <Section title="If you suspect an account compromise">
      <p>
        Change your password immediately, then email{' '}
        <a href="mailto:tweackchech@gmail.com" className="font-semibold text-red-600 hover:underline">
          tweackchech@gmail.com
        </a>{' '}
        from the address on the account. Include the approximate time you noticed the problem. We
        will review sign-in activity and lock the account while we investigate.
      </p>
    </Section>

    <Section title="Related pages">
      <Bullets
        items={[
          [
            <Link key="privacy" to="/privacy" className="font-semibold text-red-600 hover:underline">
              Privacy policy
            </Link>,
            'What data we hold and how long we keep it.',
          ],
          [
            <Link key="terms" to="/terms" className="font-semibold text-red-600 hover:underline">
              Terms of service
            </Link>,
            'Acceptable use and account responsibilities.',
          ],
          [
            <Link key="accessibility" to="/accessibility" className="font-semibold text-red-600 hover:underline">
              Accessibility statement
            </Link>,
            'How to report a usability barrier.',
          ],
        ]}
      />
    </Section>

    <Callout title="Please do not test other learners">
      <p>
        A vulnerability report is welcome. Accessing another learner’s coursework, messages or
        payment records is not. If a test requires another account, create your own and tell us what
        you need.
      </p>
    </Callout>
  </PolicyLayout>
);

export default Security;
