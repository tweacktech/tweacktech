import React, { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import IdeWorkspace from '../Component/IdeWorkspace';
import { useSeo } from '../Component/useSeo';
import { SITE } from '../lib/seo';
import { getIdePage, ideGraph, ideLanguages } from '../lib/ideCatalog';
import { BLANK_WORKSPACES } from '../lib/ideWorkspaceLinks';

/**
 * Free in-browser IDE. The editor fills the first screen. The article under it
 * is real page content for visitors and for search engines looking for an IDE.
 */
const GUIDE_KEY = 'tweack-ide-guide-open';

const IdePage = () => {
  const { language } = useParams();
  const page = getIdePage(language);
  // The guide is hidden by default. Once a reader opens it they can dismiss it
  // for good; it stays reachable from the IDE header help button.
  const [guideOpen, setGuideOpen] = useState(() => {
    try {
      return localStorage.getItem(GUIDE_KEY) === 'open';
    } catch {
      return false;
    }
  });

  const setGuide = (open) => {
    setGuideOpen(open);
    try {
      localStorage.setItem(GUIDE_KEY, open ? 'open' : 'closed');
    } catch {
      /* storage may be unavailable */
    }
  };

  useSeo(
    page
      ? {
          title: page.title,
          description: page.description,
          keywords: page.keywords,
          url: page.path,
          graph: ideGraph(page, SITE.origin),
        }
      : {},
  );

  if (!page) return <Navigate to="/ide" replace />;

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-slate-950">
      <div className="min-h-0 flex-1">
        <IdeWorkspace
          initialLanguage={page.languageId}
          heading={page.h1}
          guideOpen={guideOpen}
          onToggleGuide={setGuide}
        />
      </div>

      {guideOpen && (
        <article
          id="ide-guide-panel"
          className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-200"
        >
          <div className="mx-auto min-h-0 w-full max-w-3xl px-5 py-12">
            <p className="text-xs font-bold uppercase tracking-widest text-red-600">TweackTech IDE</p>
            <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-300">{page.intro}</p>

            <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">What you can do here</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {page.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">
              Projects, folders and saving
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              The editor is organised into projects. Each project has its own folder tree,
              open tabs and entry file, so a website, a Python exercise and a SQL practice
              set can live side by side. Use the project menu to create, rename, duplicate,
              export or delete a project, and the explorer to add folders and files.
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <li>
                Start from a website, Python, JavaScript, TypeScript or SQL template, or a
                single runnable file in any supported language.
              </li>
              <li>
                Import a ZIP, a folder, loose text files, a JSON export or the old browser
                workspace, or clone a public GitHub, GitLab, Bitbucket or Codeberg repository
                by URL. Export the current project as JSON or ZIP whenever you want a copy on
                your computer.
              </li>
              <li>
                Guests can keep 12 projects in this browser. A free account holds up to 5
                projects and 1 GB of storage, and carries browser projects across, so the same
                folders open on another device. The count drops to 3, then 2, once the projects
                get large so one big project cannot crowd out the rest.
              </li>
              <li>
                Autosave runs while you type. The save badge in the header shows whether the
                current project is saved locally, syncing or waiting to retry.
              </li>
              <li>
                Use the fullscreen button in the header to give the editor the whole screen;
                Escape leaves fullscreen.
              </li>
            </ul>

            <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">
              When a project needs a full toolchain
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              The editor runs code in your browser and on a free remote runner, so it suits
              lessons, exercises and small scripts. A framework that installs packages, connects
              to a database or starts a server — Laravel, Next.js, Express, a Go module, a Rust
              crate — needs a real machine. Press <strong>Full project</strong> above the editor
              to open the repository in a full workspace, or to download the files and continue on
              your computer.
            </p>
            <ul className="mt-4 space-y-3">
              {BLANK_WORKSPACES.map((workspace) => (
                <li key={workspace.id} className="text-sm leading-relaxed">
                  <a
                    href={workspace.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-semibold text-red-600 hover:underline dark:text-red-400"
                  >
                    {workspace.label}
                  </a>
                  <span className="text-slate-600 dark:text-slate-300"> — {workspace.note}</span>
                </li>
              ))}
            </ul>

            <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">Choose a language</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Each language opens in this same IDE. JavaScript, TypeScript, Python and SQL run on your device. Compiled languages run one file at a time when you press Run.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              <li>
                <Link
                  to="/ide"
                  className={`inline-block rounded-full border px-3 py-1 text-sm ${
                    !page.languageId
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-slate-300 text-slate-700 hover:border-red-500 dark:border-slate-700 dark:text-slate-200'
                  }`}
                >
                  All languages
                </Link>
              </li>
              {ideLanguages.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/ide/${item.id}`}
                    className={`inline-block rounded-full border px-3 py-1 text-sm ${
                      item.id === page.languageId
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-slate-300 text-slate-700 hover:border-red-500 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {item.label} IDE
                  </Link>
                </li>
              ))}
            </ul>

            <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">Questions</h2>
            <div className="mt-4 space-y-3">
              {page.faq.map((item) => (
                <details key={item.q} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800" open>
                  <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white">{item.q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.a}</p>
                </details>
              ))}
            </div>

            <p className="mt-10 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              When you want a full course instead of a scratch file, start with the{' '}
              <Link to="/courses" className="font-semibold text-red-600 hover:underline">
                TweackTech course catalogue
              </Link>
              . Lessons include the same kind of runnable examples, plus quizzes and a certificate.
            </p>

            <button
              type="button"
              onClick={() => setGuide(false)}
              className="mt-10 rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:border-red-500 hover:text-red-600 dark:border-slate-700 dark:text-slate-200"
            >
              Done reading — hide this guide
            </button>
          </div>
        </article>
      )}
    </div>
  );
};

export default IdePage;
