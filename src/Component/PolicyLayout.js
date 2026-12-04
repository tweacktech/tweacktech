import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import Breadcrumbs from './Breadcrumbs';
import { useSeo } from './useSeo';

/**
 * Shared layout for the public trust pages: editorial policy, accessibility,
 * security, changelog. Keeping one layout means every page has the same
 * breadcrumb, typography and contact footer, which is what reviewers and
 * readers expect from an institution rather than a side project.
 */
const PolicyLayout = ({
  eyebrow = 'TweackTech trust centre',
  title,
  description,
  url,
  updated,
  intro,
  children,
  graph,
}) => {
  useSeo({ title, description, url, type: 'article', graph });

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <Navbar />
      <main className="container-page py-8 sm:py-10">
        <div className="mx-auto max-w-4xl">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />

          <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
            <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
                {eyebrow}
              </p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {title}
              </h1>
              {intro && (
                <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                  {intro}
                </p>
              )}
              {updated && (
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Reviewed {updated}
                </p>
              )}
            </header>

            <div className="mt-7 space-y-7 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {children}
            </div>

            <footer className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800">
              <p>
                Questions about this page?{' '}
                <Link to="/contact" className="font-semibold text-red-600 hover:underline">
                  Contact the TweackTech team
                </Link>{' '}
                or email{' '}
                <a
                  href="mailto:tweackchech@gmail.com"
                  className="font-semibold text-red-600 hover:underline"
                >
                  tweackchech@gmail.com
                </a>
                .
              </p>
            </footer>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export const Section = ({ title, children, id }) => (
  <section id={id} className="scroll-mt-24">
    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
    <div className="mt-2 space-y-3">{children}</div>
  </section>
);

export const Bullets = ({ items }) => (
  <ul className="list-disc space-y-1.5 pl-5">
    {items.map((item, index) => (
      <li key={index}>
        {Array.isArray(item) ? (
          <>
            <strong className="font-semibold text-slate-900 dark:text-white">{item[0]}</strong>{' '}
            {item[1]}
          </>
        ) : (
          item
        )}
      </li>
    ))}
  </ul>
);

export const Callout = ({ title, children }) => (
  <div className="rounded-xl border border-red-100 bg-red-50/70 p-4 dark:border-red-900/40 dark:bg-red-950/30">
    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
    <div className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">{children}</div>
  </div>
);

export default PolicyLayout;
