import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  BookOpen,
  Building2,
  ExternalLink,
  FileJson,
  GraduationCap,
  KeyRound,
  Loader2,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import axios from 'axios';
import PolicyLayout, { Bullets, Callout, Section } from '../Component/PolicyLayout';
import { SITE } from '../lib/seo';
import schema from '../lib/schema';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';
const unwrap = (body) => (body && typeof body === 'object' && 'data' in body ? body.data : body);

const FAQ = [
  {
    question: 'Is a TweackTech certificate an accredited qualification?',
    answer:
      'No. TweackTech is an independent learning platform. Our certificates are completion credentials that record the course, the assessment rules and the learner result. They are not a university degree, a government-accredited qualification or a professional licence.',
  },
  {
    question: 'How can an employer check a TweackTech certificate?',
    answer:
      'Open the verification page and enter the certificate ID printed on the certificate. The page returns the learner name, course, issue date and quiz average, and confirms the record is registered to that learner. Employers can also download the machine-readable Open Badges 3.0 credential and verify its Ed25519 signature against our public key.',
  },
  {
    question: 'What does a learner need to do to earn a certificate?',
    answer:
      'Complete every published lesson and pass every module quiz with at least 80% (8 out of 10). Quizzes can be retaken without limit; the correct answers and explanations unlock once you pass, so the key cannot be used for a free retake. Paid courses also require the payment to be settled before the certificate is issued.',
  },
  {
    question: 'Are the assessments proctored?',
    answer:
      'No. Module quizzes are open-book and self-paced. The credential states this clearly. A proctored, identity-verified assessment tier is on our roadmap, and we will only describe it as proctored once identity checks and session recording are actually in place.',
  },
  {
    question: 'Does TweackTech guarantee a job after certification?',
    answer:
      'No. The Talent Hub lets learners publish a profile that employers can discover, but we do not sell job guarantees or publish placement rates we cannot evidence. Any outcome we report is measured from real accounts and labelled with its sample size.',
  },
];

const stats = [
  { key: 'certificates', label: 'Certificates issued', icon: BadgeCheck },
  { key: 'learners', label: 'Enrolled learners', icon: Users },
  { key: 'courses', label: 'Published courses', icon: BookOpen },
  { key: 'questions', label: 'Quiz questions', icon: GraduationCap },
];

const Recognition = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API_URL}/certificates/stats`)
      .then((res) => {
        if (!cancelled) setSummary(unwrap(res.data));
      })
      .catch(() => {
        /* The page still explains the standard when the API is unreachable. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openCredential = (event) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    const last = trimmed.replace(/\/+$/, '').split('/').pop();
    navigate(`/verify/${encodeURIComponent(last)}`);
  };

  const graph = [
    schema.faqGraph(FAQ, '/recognition', SITE.origin),
    schema.breadcrumbGraph(
      [
        { name: 'Home', path: '/' },
        { name: 'Recognition and credentials', path: '/recognition' },
      ],
      SITE.origin,
    ),
  ];

  return (
    <PolicyLayout
      eyebrow="Recognition and credentials"
      title="Credentials that can be checked, not just collected"
      description="How TweackTech certificates work, what they prove, how employers verify them, and the open standards behind every credential."
      url="/recognition"
      updated="2 December 2026"
      intro="A certificate is only worth something when a stranger can check it. This page explains exactly what a TweackTech credential contains, how verification works, and where the limits are."
      graph={graph}
    >
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ key, label, icon: Icon }) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
          >
            <Icon className="h-5 w-5 text-red-600" />
            <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {summary ? Number(summary[key] || 0).toLocaleString() : '—'}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {label}
            </p>
          </div>
        ))}
      </section>
      <p className="text-xs text-slate-500">
        Live aggregate counts from the TweackTech database. Only totals are published, never
        learner identities.
      </p>

      <Section title="What a TweackTech credential proves">
        <p>
          Every certificate is tied to one learner, one course and one issuance date. It records
          that the learner opened every published lesson, passed every module quiz with at least
          80%, and — for a paid course — settled the course fee. It does not claim more than that.
        </p>
        <Bullets
          items={[
            ['Course and level.', 'The exact course title, level and duration shown on the syllabus.'],
            ['Assessment result.', 'The learner’s best score on each module quiz and the resulting average.'],
            ['Integrity statement.', 'The credential states that quizzes are open-book and not proctored.'],
            ['Permanent ID.', 'A unique certificate code that resolves to a public verification page.'],
          ]}
        />
      </Section>

      <Section title="Verify a certificate now">
        <form onSubmit={openCredential} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="certificate-code" className="sr-only">
            Certificate ID
          </label>
          <input
            id="certificate-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="Paste a certificate ID or verification link"
            className="input-field flex-1"
            autoComplete="off"
          />
          <button type="submit" className="btn-primary justify-center">
            <Search className="h-4 w-4" /> Verify
          </button>
        </form>
        <p className="text-xs text-slate-500">
          Certificate IDs look like <span className="font-mono">TT-XXXXXXXXXXXX</span>. You can
          paste the full <span className="font-mono">/verify/…</span> link too.
        </p>
      </Section>

      <Section title="Built on open standards">
        <p>
          A PDF alone cannot be verified by another system. Every TweackTech certificate is also
          published as an <strong>Open Badges 3.0</strong> credential that follows the{' '}
          <strong>W3C Verifiable Credentials</strong> data model, signed with an Ed25519 key.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: FileJson,
              title: 'Machine-readable',
              body: 'Download the credential JSON and read the course, result and criteria without a TweackTech account.',
            },
            {
              icon: KeyRound,
              title: 'Signed, not screenshotted',
              body: 'A JWT proof binds the credential to the issuer key. Editing the JSON invalidates the signature.',
            },
            {
              icon: ShieldCheck,
              title: 'Public key',
              body: 'The issuer publishes a JWKS document so an employer can verify a credential offline, years later.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
            >
              <Icon className="h-5 w-5 text-red-600" />
              <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
        <p className="flex flex-wrap items-center gap-3 text-xs">
          <a
            href={`${API_URL}/certificates/keys`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
          >
            Public key (JWKS) <ExternalLink className="h-3 w-3" />
          </a>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500">
            Verification method: <span className="font-mono">EdDSA / Ed25519</span>
          </span>
        </p>
      </Section>

      <Section title="Assessment standards">
        <Bullets
          items={[
            ['Ten questions per module.', 'Every module ends in a ten-question quiz drawn from the module’s lessons.'],
            ['Eighty percent to pass.', 'Eight correct answers unlock the next module. Unlimited retakes are allowed.'],
            ['Explanations, not just scores.', 'Correct answers and explanations unlock the moment you pass, so a failed attempt reports your score without handing out the key.'],
            ['Completion is recorded per lesson.', 'Progress is saved as each lesson is opened; there is no single “mark complete” button.'],
            ['Certificates are permanent.', 'A certificate code cannot be reassigned. Corrections are reviewed by the curriculum team.'],
          ]}
        />
      </Section>

      <Section title="For employers and reviewers">
        <p>
          Use the verification box above to check a candidate’s certificate. The result shows the
          learner name, course, issue date, quiz average and number of modules assessed. If you
          need a portable copy, open the credential JSON link on the
          verification page and check the JWT against the public key.
        </p>
        <p>
          You can also review the full <Link to="/courses" className="font-semibold text-red-600 hover:underline">course catalogue</Link>{' '}
          and download any course syllabus from its detail page. Syllabi list outcomes, modules,
          assessment rules and the certificate criteria before a learner enrols.
        </p>
      </Section>

      <Callout title="What we do not claim">
        <p>
          TweackTech is not a university and our certificates are not government-accredited
          qualifications. Quizzes are not proctored, and we do not guarantee employment. We publish
          these limits on purpose: a credential is only trustworthy when its issuer is precise about
          what it certifies.
        </p>
      </Callout>

      <Section title="Questions employers ask">
        <div className="space-y-4">
          {FAQ.map((item) => (
            <div key={item.question}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.question}</h3>
              <p className="mt-1">{item.answer}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Related policies">
        <Bullets
          items={[
            [
              <Link key="syllabus" to="/courses" className="font-semibold text-red-600 hover:underline">
                Course syllabi
              </Link>,
              'Outcomes, module breakdown, assessment rules and certificate requirements for every course.',
            ],
            [
              <Link key="editorial" to="/editorial-policy" className="font-semibold text-red-600 hover:underline">
                Editorial policy
              </Link>,
              'How course material and blog articles are written, reviewed and corrected.',
            ],
            [
              <Link key="accessibility" to="/accessibility" className="font-semibold text-red-600 hover:underline">
                Accessibility statement
              </Link>,
              'Our WCAG 2.2 AA target, the checks we run and how to report a barrier.',
            ],
            [
              <Link key="security" to="/security" className="font-semibold text-red-600 hover:underline">
                Security and disclosure
              </Link>,
              'How to report a vulnerability and what you can expect from us.',
            ],
          ]}
        />
      </Section>

      <div className="flex flex-wrap gap-2">
        <Link to="/courses" className="btn-primary">
          <Building2 className="h-4 w-4" /> Browse courses
        </Link>
        <Link to="/talent" className="btn-secondary">
          <Users className="h-4 w-4" /> Meet the talent
        </Link>
      </div>
      {summary === null && (
        <p className="flex items-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-3 w-3 animate-spin" /> Loading live credential totals…
        </p>
      )}
    </PolicyLayout>
  );
};

export default Recognition;
