# Design QA — Modern Heritage redesign

- Source visual truth: `/Users/alfredtackie-quaye/.codex/generated_images/01a27a4b-5c8d-79c0-aec8-bf5ff9ed7ac8/exec-b151a6b8-649b-4f81-8e5a-9db5a4b05cd6.png`
- Implementation screenshots: `design-qa-desktop.png`, `design-qa-mobile.png`
- Combined comparison: `design-qa-comparison.png`
- Desktop viewport: 1440 × 1024 CSS px, device scale factor 1
- Mobile viewport: 390 × 844 CSS px, device scale factor 1
- Source pixels: 1488 × 1058
- Desktop implementation pixels: 1440 px wide full-page capture; top 1440 × 1024 normalized to 720 × 512 for comparison
- State: public homepage, unauthenticated, initial load

## Full-view comparison evidence

The source and implementation were placed together in `design-qa-comparison.png`. Both use a cream masthead, authentic full-width sanctuary photograph, editorial serif hero, evergreen identity, cream service-information band, and a prominent Plan Your Visit action. The implementation intentionally retains the existing information architecture and authentic supplied imagery instead of reproducing generated people or unsupported pastoral photography.

## Focused evidence

The above-the-fold desktop region was compared at equal normalized dimensions because this is where typography, masthead density, hero crop, service-time hierarchy and calls to action are fidelity-critical. A separate 390 × 844 mobile capture verified responsive stacking, readable service information and unobstructed primary action.

## Findings

- Fonts and typography: passed. Source Serif 4 now gives every public heading a sturdy, readable editorial voice while Inter remains the legible body, navigation and form face. Legacy 12px inner-page copy was raised to 14px and mobile form controls use a 16px minimum.
- Spacing and layout rhythm: passed. The hero, cream information band and first content section follow the reference hierarchy. The existing site retains longer page sections below the reference crop by design.
- Colors and tokens: passed. The application now uses evergreen, parchment cream, white and sage across shared tokens; gold is no longer a dominant brand colour.
- Image quality and asset fidelity: passed. The authentic sanctuary and church assets are used, with responsive source sets and restrained overlays. No generated pastoral portrait was introduced.
- Copy and content: passed. Plan Your Visit is primary, Watch Latest Message is secondary, and service times are immediately visible.
- Responsive behavior: passed at 1440 × 1024 and 390 × 844.
- Accessibility: Axe reported 41 passes and 0 violations on the homepage. This is automated evidence, not a complete WCAG certification.

## Interaction and console checks

- Plan Your Visit navigated to `/plan-a-visit` at desktop and mobile sizes.
- The mobile navigation opened and exposed the Prayer Request control.
- All 11 public routes rendered a visible H1 and main region, scrolled successfully, and produced no console errors.
- No browser console or page errors were observed in either viewport.

## Comparison history

1. Initial implementation used a heavy sans-serif display face, which was a P2 mismatch against Option 3's church-oriented editorial character.
2. Instrument Serif moved the design in the correct direction but remained too delicate for easy reading.
3. The display system was changed to Source Serif 4, small inner-page text was raised, and desktop/mobile views were recaptured.
4. The revised comparison resolved the typography and legibility mismatch; no actionable P0/P1/P2 issues remain.

## Follow-up polish

- P3: A future photography session could replace remaining stock ministry imagery with congregation-owned photographs.
- P3: Confirm and add official Facebook, Instagram and TikTok profile URLs through the admin content manager.

final result: passed
