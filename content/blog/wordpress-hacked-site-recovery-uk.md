---
title: WordPress Hacked Site Recovery & Google Re-Indexing Guide UK
metaTitle: WordPress Hacked Site Recovery Guide UK
slug: wordpress-hacked-site-recovery-uk
description: How UK businesses clean compromised WordPress installs, remove spam URLs with 410 Gone headers, secure hosting and recover Google UK rankings.
summaryAnswer: Recovering a hacked WordPress site requires isolating hosting credentials first, wiping and reinstalling clean WordPress core and verified plugins from trusted sources, returning HTTP 410 Gone headers on injected spam paths, revoking stale admin users, and resubmitting a verified XML sitemap in Google Search Console.
category: Website Security
datePublished: 2026-12-09
dateModified: 2026-12-09
readingTime: 7 min read
author: WPCarePoint Engineering Team
relatedServicePath: /services/website-care-support/
relatedServiceLabel: Explore Website Care & Recovery
companionPostPath: /blog/wordpress-maintenance-checklist-uk/
companionPostLabel: UK WordPress Maintenance Checklist
---

## Why quick plugin scans rarely finish a WordPress cleanup

Running an automated security scanner after a WordPress compromise often deletes visible malware files while leaving hidden backdoors inside `mu-plugins`, scheduled cron events, database options, or stale hosting FTP accounts. Days later, the same injected spam pages return.

Proper recovery treats the entire hosting and application stack as untrusted until verified clean—and prevents future attacks through a structured [UK WordPress maintenance workflow](/blog/wordpress-maintenance-checklist-uk/).

> Never just delete suspicious PHP lines from a compromised server. Replace WordPress core, theme files, and plugins from clean upstream releases after rotating every hosting, database, and administrator credential.

## 1. Lock down access and preserve forensic evidence

Before deleting infected files, record what changed and close active entry paths so attackers cannot re-enter mid-cleanup:

1. Take an isolated diagnostic copy of the database and file tree offline so you can audit injection timestamps later.
2. Rotate hosting control panel, SSH/SFTP, database user, and WordPress administrator passwords immediately.
3. Rotate all WordPress salts in `wp-config.php` to invalidate every active browser session cookie.
4. Inspect `wp_users` and `wp_usermeta` for rogue administrator accounts and remove any unrecognised SSH keys or FTP users.

## 2. Rebuild clean application files outside compromised directories

Trying to manually disinfect hundreds of altered core files is error-prone. Clean file replacement is faster and verifiable:

- Download fresh WordPress core files directly from official upstream releases rather than copying from another folder on the same host.
- Reinstall active commercial or repository plugins and themes from verified vendor sources; discard abandoned plugins that no longer receive security patches.
- Audit `/wp-content/uploads/` strictly for executable `.php` files or disguised script uploads—media directories should hold images and documents, never executable PHP.
- Review `wp-content/mu-plugins/` and `.htaccess` or Nginx rules for malicious redirects targeting search engine bots.

## 3. Audit the database and clean spam URLs properly

Modern WordPress compromises frequently inject thousands of promotional or casino spam routes into `wp_posts`, `wp_options`, or rewrite rules. Removing them cleanly requires both database hygiene and disciplined HTTP status handling:

| Symptom | Required Cleanup Action | Search Console Follow-Up |
| --- | --- | --- |
| Injected spam posts | Delete spam rows and flush WordPress rewrite rules | Serve `HTTP 410 Gone` so Google drops spam URLs cleanly |
| Malicious `wp_options` script | Inspect `siteurl`, `home`, and widget/header payloads | Confirm clean `<title>` and canonical tags across pages |
| Rogue admin users | Delete unknown users and enforce 2FA on real staff | Review Google Search Console Users & Permissions |
| Redirect rules in `.htaccess` | Replace rewrite rules with clean canonical/HTTPS rules | Re-verify live pages with URL Inspection |

- Use `HTTP 410 Gone` (not soft-`200` redirects to the homepage) for confirmed injected spam URLs—bulk-redirecting spam to `/` passes toxic signals straight to your root domain.
- Protect legitimate historical URLs during any recovery or redesign using our [WordPress 301 redirect migration workflow](/blog/wordpress-301-redirect-migration-guide-uk/).

## 4. Clean Google Search Console and verify your clean sitemap

Once your production site serves clean HTML and verified canonical routes, repair trust with search crawlers:

1. Remove any unauthorised Search Console owners or verification files left behind inside your domain DNS or root directory.
2. Confirm `/robots.txt` allows crawling of genuine pages while keeping search crawlers out of private admin endpoints.
3. Submit an accurate `/sitemap.xml` listing only verified, intentional public URLs.
4. Inspect key service pages via URL Inspection to confirm clean British English metadata, valid SSL, and accurate structured data.

## 5. Prevent repeat compromises with ongoing stewardship

Most UK WordPress compromises trace back to unpatched plugins, shared hosting without account isolation, or missing off-site backups. Pairing a clean rebuild with [Website Care & Technical Support](/services/website-care-support/) or standalone [WordPress Speed Optimisation](/wordpress-speed-optimisation/) keeps updates staging-tested and recoverable.

Need calm technical recovery or a written malware audit? Email `contact@wpcarepoint.co.uk` via our [contact page](/contact/) with your domain URL for straightforward scoping.
