---
title: WCAG 2.2 Level AA Accessibility Checklist for UK WordPress Websites
metaTitle: WordPress WCAG 2.2 AA Accessibility UK
slug: wordpress-wcag-22-aa-accessibility-uk
description: Practical UK WordPress guide covering WCAG 2.2 AA colour contrast, keyboard focus rings, ARIA accordions, semantic landmarks and mobile targets.
summaryAnswer: Building a WordPress website to WCAG 2.2 Level AA standards requires verifiable 4.5:1 body text contrast, unbroken visible focus indicators never hidden behind sticky headers, semantic HTML buttons and ARIA accordions, clean heading hierarchy, and generous touch targets at narrow mobile viewports.
category: Accessibility & UX
datePublished: 2026-12-09
dateModified: 2026-12-09
readingTime: 6 min read
author: WPCarePoint Engineering Team
relatedServicePath: /services/branding-brand-identity/
relatedServiceLabel: Explore Branding & Web Design Systems
companionPostPath: /blog/gutenberg-block-themes-vs-page-builders-uk/
companionPostLabel: WordPress Block Themes vs Page Builders
---

## Why accessibility overlays fail UK organisations

Purchasing a single-line JavaScript accessibility toolbar widget does not make an inaccessible WordPress theme compliant—and frequently clashes with native screen readers and keyboard navigation. Real accessibility under the UK Equality Act 2010 and Public Sector Bodies Accessibility Regulations comes from clean semantic markup and verified visual design systems baked into the theme itself.

At WPCarePoint, accessibility contrast, typography scale, and keyboard predictability form part of our core [Branding & Brand Identity](/services/branding-brand-identity/) and [Website Development](/services/website-development/) standards.

> Fix contrast, focus visibility, heading hierarchy, and semantic HTML controls inside your WordPress theme and components—never rely on third-party accessibility overlay widgets.

## 1. Visual contrast and WCAG 2.2 focus visibility

1. Verify all standard body copy maintains at least **4.5:1 contrast** against its background (`3:1` minimum for large headings and UI boundaries/focus indicators).
2. Never remove browser outlines with `outline: none` without supplying a clear, high-contrast `:focus-visible` ring.
3. Under **WCAG 2.2 Focus Not Obscured**, apply clean `scroll-margin-top` offsets on anchor headings and form fields so fixed navigation bars never cover the focused element when tabbing down a page.

## 2. Semantic interactive controls instead of clickable `<div>` or `<li>` elements

Screen readers and keyboard users rely on native browser roles (`<a href>` for navigation, `<button type="button">` for actions):

| Component | Accessible Pattern | Common Theme Mistake |
| --- | --- | --- |
| Skip link | Visible on focus linking to `#main-content` | Missing or hidden off-screen permanently |
| Mobile drawer | `inert` + `aria-hidden` on background + Escape close | Focus tabs silently behind open drawer |
| FAQ accordion | Native `<button aria-expanded aria-controls>` | Clickable `<div>` unreachable by `Enter`/`Space` |
| Comparison table | Real `<table>`, `<thead>`, `<th>` & overflow wrapper | Nested `div` grids breaking narrow screens |

Building on clean native blocks—as explored in our [Gutenberg block themes guide](/blog/gutenberg-block-themes-vs-page-builders-uk/)—avoids many of the nested ARIA bugs introduced by bloated third-party widgets.

## 3. Touch targets, mobile zoom, and reduced motion

- Ensure buttons, navigation links, and mobile menu controls meet comfortable tap sizing (`44×44px` effective area where feasible) without clipping at `320px` viewport width.
- Never lock mobile zoom with `user-scalable=no` or `maximum-scale=1` inside the viewport meta tag.
- Respect `prefers-reduced-motion: reduce` across CSS transitions, marquees, and scroll reveals—something equally critical during sensitive flows like [UK WooCommerce checkout](/blog/woocommerce-checkout-uk-vat-stripe-sca/).

Want a practical engineering review of your WordPress theme's contrast, keyboard navigation, and mobile usability? Email `contact@wpcarepoint.co.uk` via our [contact page](/contact/) with your website URL.
