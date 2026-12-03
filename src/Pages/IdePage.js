import React, { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import IdeWorkspace from '../Component/IdeWorkspace';
import { useSeo } from '../Component/useSeo';
import { SITE } from '../lib/seo';
import { getIdePage, ideGraph, ideLanguages } from '../lib/ideCatalog';

/**
 * Free in-browser IDE. The editor fills the first screen. The article under it
 * is real page content for visitors and for search engines looking for an IDE.
 */
const GUIDE_KEY = 'tweack-ide-guide-open';

const IdePage = () => {
  const { language } = useParams();
  const page = getIdePage(language);
  // The guide is visible for first-time visitors and crawlers. Once a reader
  // hides it, the choice sticks so the editor keeps the full screen.
  const [guideOpen, setGuideOpen] = useState(() => {
    try {
      return localStorage.getItem(GUIDE_KEY) !== 'closed';
    } catch {
      return true;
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
    <>
      <div className="h-[100dvh]">
        <IdeWorkspace initialLanguage={page.languageId} heading={page.h1} />
      </div>

      <div className="border-t border-slate-800 bg-slate-950 px-5 py-2 text-center">
        <button
          type="button"
          onClick={() => setGuide(!guideOpen)}
          className="text-xs font-semibold text-slate-300 hover:text-white"
          aria-expanded={guideOpen}
        >
          {guideOpen ? 'Hide this guide and keep the full-screen IDE' : 'Show the IDE guide'}
        </button>
      </div>

      {guideOpen && (
      <article className="border-t border-slate-800 bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-200">
        <div className="mx-auto max-w-3xl px-5 py-12">
          <p className="text-xs font-bold uppercase tracking-widest text-red-600">TweackTech IDE</p>
          <p className="mt-3 text-lg leading-relaxed text-slate-600 dark:text-slate-300">{page.intro}</p>

          <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">What you can do here</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {page.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>

          <h2 className="mt-10 text-xl font-bold text-slate-900 dark:text-white">Choose a language</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Each language opens in this same IDE. JavaScript, TypeScript, Python and SQL run on your device. Compiled languages run when you press Run.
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
    </>
  );
};

export default IdePage;
