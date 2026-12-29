import { useLayoutEffect } from "react";

/**
 * Marks where a page's chosen section begins (the About tabs, the sermon
 * filters). Put it on an element just above that section's controls.
 */
export const SECTION_START = "data-section-start";

const sectionStart = () =>
  document.querySelector<HTMLElement>(`[${SECTION_START}]`);

// "instant" on purpose: the site's smooth scrolling (index.css) would
// otherwise turn these jumps into long glides that can stop short.

/** Jumps to the section start, leaving room for the sticky site header. */
export const scrollToSectionStart = (behavior: ScrollBehavior = "instant") => {
  const target = sectionStart();
  if (!target) return false;
  target.scrollIntoView({ block: "start", behavior });
  return true;
};

/**
 * After switching tabs further down a page, bring the reader back up to the
 * start of the new tab. Does nothing when the tab bar is already in view.
 */
export const revealSectionStart = () => {
  const target = sectionStart();
  // 80px: the sticky site header is 76px tall, so anything above that is hidden.
  if (target && target.getBoundingClientRect().top < 80) {
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }
};

/**
 * Runs once the newly opened page has been drawn: opens it at the top, or at
 * the section the visitor picked (About > Our Beliefs, a sermon series).
 * Scrolling here, rather than when the link is clicked, means the page fade
 * and lazy loading can no longer leave the visitor part-way down a page.
 */
export function PageScroll({ section }: { section?: string }) {
  useLayoutEffect(() => {
    if (section && scrollToSectionStart()) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [section]);
  return null;
}
