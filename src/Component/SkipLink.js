import React from 'react';

/**
 * Keyboard users should be able to jump past the navigation on every page.
 * Pages in this app each render their own shell, so instead of relying on a
 * single `<main id>`, this finds the first landmark or heading in the document
 * and moves focus there.
 */
const SkipLink = () => {
  const jump = (event) => {
    event.preventDefault();
    const target =
      document.querySelector('main, [role="main"]') ||
      document.querySelector('main h1, h1') ||
      document.getElementById('main-content');
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: false });
    target.scrollIntoView({ block: 'start' });
  };

  return (
    <a
      href="#main-content"
      onClick={jump}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-skip focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-red-700 focus:shadow-lg dark:focus:bg-slate-900 dark:focus:text-red-300"
    >
      Skip to content
    </a>
  );
};

export default SkipLink;
