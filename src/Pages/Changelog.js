import React from 'react';
import { Link } from 'react-router-dom';
import PolicyLayout, { Bullets, Section } from '../Component/PolicyLayout';
import { SITE } from '../lib/seo';
import schema from '../lib/schema';

const releases = [
  {
    version: '2026.12.6',
    date: '5 December 2026',
    title: 'A route from the IDE to a full project workspace',
    items: [
      'A Full project button above the editor explains what runs in the page and opens a GitHub repository in GitHub Codespaces, StackBlitz or Gitpod. Paste a full URL, an SSH address or owner/repo.',
      'The same dialog downloads the current project as a ZIP, ready to upload to a repository or open on your computer.',
      'The guide and FAQ now say plainly which projects run here: scripts and single files, plus multi-file JavaScript and Python. Frameworks that need npm, Composer, a database or a dev server need a real workspace.',
    ],
  },
  {
    version: '2026.12.5',
    date: '5 December 2026',
    title: 'Clone Git repositories, storage limits and fullscreen in the IDE',
    items: [
      'Clone a public repository from GitHub, GitLab, Bitbucket or Codeberg by URL. The archive is fetched on the server, restricted to an allow-list of hosts with a size and time limit, then opened with the existing ZIP importer.',
      'A signed-in account holds up to 5 projects and 1 GB of storage. Above half the quota the project count drops to 3, and above three quarters to 2, so one very large project cannot fill the account. Usage is shown in the project menu.',
      'The IDE header now has a fullscreen toggle. Escape, F11 or the same button returns to the page, and the control only appears where the browser supports element fullscreen.',
      'The syntax overlay now renders every character, including punctuation and whitespace, so the coloured text lines up exactly with the editor for every supported language.',
      'Importing is one dialog: ZIP, folder, loose files, JSON export, old browser workspace or a Git clone URL.',
    ],
  },
  {
    version: '2026.12.4',
    date: '4 December 2026',
    title: 'Project workspaces, folders and cloud save in the IDE',
    items: [
      'The browser IDE now works in projects. Every project has a folder tree, nested files, open tabs, quick open with Ctrl+P, inline rename, drag-and-drop moves and right-click actions.',
      'New projects can start from a linked HTML/CSS/JavaScript website, a multi-file Python project, a CommonJS JavaScript app, TypeScript, SQL practice or a single runnable file.',
      'HTML previews inline linked local stylesheets and scripts, Python runners load sibling modules, and JavaScript projects resolve require() across the project tree.',
      'Projects can be imported from a ZIP, a folder, loose text files, a JSON export or the older browser workspace, and exported as JSON or ZIP.',
      'Signed-in learners keep up to 5 projects and 1 GB of storage and can carry browser projects across after signing in. Guests keep up to 12 projects in this browser.',
      'Autosave now reports a clear save state, retries failed cloud saves and flushes pending edits when the tab is hidden.',
    ],
  },
  {
    version: '2026.12.2',
    date: '2 December 2026',
    title: 'Verifiable credentials, public syllabi and a recognition page',
    items: [
      'Every certificate now has a machine-readable Open Badges 3.0 credential, signed with Ed25519 and published alongside the human verification page.',
      'A public JWKS endpoint lets employers verify a credential without contacting TweackTech.',
      'The verification page shows the assessed modules, quiz average and the limits of the credential.',
      'Each course has a printable syllabus covering outcomes, modules, assessment rules and certificate criteria.',
      'New trust pages: recognition, editorial policy, accessibility statement, security and disclosure, and this changelog.',
    ],
  },
  {
    version: '2026.11.29',
    date: '29 November 2026',
    title: 'Study windows, deadline reminders and calendar events',
    items: [
      'Enrolments now carry a study start date and a deadline derived from the published course duration.',
      'The dashboard and calendar show the deadline; expired enrolments lock unfinished lessons while keeping completed lessons readable.',
      'Daily reminder emails and in-app notifications are sent three days and one day before a deadline.',
      'Administrators can extend a deadline by seven days from the enrolment view.',
      'The server enforces lesson locks, not just the interface.',
    ],
  },
  {
    version: '2026.11.27',
    date: '27 November 2026',
    title: 'Ten-question module quizzes and complete lesson guides',
    items: [
      'Every module ends in a ten-question quiz with an 80% pass mark and unlimited retakes.',
      'Every published lesson now has a written guide, worked example, common mistakes and a practice task.',
      'The first lesson of every course is free to read without an account.',
      'Study mode blocks page refresh so a quiz attempt cannot be reset accidentally.',
      'Lesson navigation returns to the top of the page instead of keeping the previous scroll position.',
    ],
  },
  {
    version: '2026.11.24',
    date: '24 November 2026',
    title: 'Notification inbox and dashboard rebuild',
    items: [
      'A notification bell with unread counts, per-item delete and clear-all is available across the learner and admin headers.',
      'Dashboard stat cards and continue-learning cards are fully tappable on small screens.',
      'The jobs card stays hidden until a learner completes a course.',
      'Display currency follows the visitor’s country, with the payment currency still chosen at checkout.',
      'The top navigation was reduced to five public sections: Courses, Blog, Jobs, Talent Hub and Mentors.',
    ],
  },
  {
    version: '2026.11.22',
    date: '22 November 2026',
    title: 'Crawlable pages, IDE guides and a cleaner public catalogue',
    items: [
      'Public pages are prerendered with real HTML, unique titles, canonicals and structured data so search engines and reviewers see content without running JavaScript.',
      'The IDE hub and 18 language pages now have their own guides, FAQs and schema.',
      'The sitemap was rebuilt to include public learning pages only; lessons, jobs and profiles stay out.',
      'Course covers use unique artwork per level instead of repeated stock images.',
      'Source maps are excluded from production builds.',
    ],
  },
  {
    version: '2026.11.18',
    date: '18 November 2026',
    title: 'Editorial expansion and accessibility pass',
    items: [
      'The blog expanded to more than 50 technical and career articles, each with a unique cover, reading time and word count.',
      'AdSense was restricted to editorial routes; authentication, IDE and task pages never load ads.',
      'Responsive fixes across the IDE, calendar and code playground.',
      'Consent settings and cookie controls were made reachable from every page footer.',
    ],
  },
];

const Changelog = () => (
  <PolicyLayout
    eyebrow="Product changelog"
    title="What changed at TweackTech"
    description="A dated record of what TweackTech shipped: credentials, courses, assessments, accessibility and platform fixes."
    url="/changelog"
    updated="2 December 2026"
    intro="We publish changes because learners and employers deserve to know what the platform does today. Entries are written when a change reaches production, not when it is planned."
    graph={[
      schema.breadcrumbGraph(
        [
          { name: 'Home', path: '/' },
          { name: 'Changelog', path: '/changelog' },
        ],
        SITE.origin,
      ),
    ]}
  >
    <div className="space-y-8">
      {releases.map((release) => (
        <section
          key={release.version}
          className="border-l-2 border-red-200 pl-5 dark:border-red-900/50"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-red-600 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
              {release.version}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {release.date}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
            {release.title}
          </h2>
          <div className="mt-2">
            <Bullets items={release.items} />
          </div>
        </section>
      ))}
    </div>

    <Section title="How releases are numbered">
      <p>
        Versions use the production date: <span className="font-mono">year.month.release</span>. A
        change to course content alone does not get a version; a change to how the platform behaves
        does. The changelog keeps the last six releases. Older entries are available on request.
      </p>
    </Section>

    <Section title="Report a regression">
      <p>
        If something described here does not work for you, tell us at{' '}
        <a href="mailto:tweackchech@gmail.com" className="font-semibold text-red-600 hover:underline">
          tweackchech@gmail.com
        </a>{' '}
        with the version number and the page. Regressions are treated as bugs, not feedback.
      </p>
      <p>
        For security issues, please follow the{' '}
        <Link to="/security" className="font-semibold text-red-600 hover:underline">
          responsible disclosure process
        </Link>{' '}
        instead of posting details publicly.
      </p>
    </Section>
  </PolicyLayout>
);

export default Changelog;
