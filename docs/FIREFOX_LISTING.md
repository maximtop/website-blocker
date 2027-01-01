# Firefox listing

## Listing fields

- Name: Website Blocker: MT
- AMO slug: website-blocker-mt
- Default listing locale: English (US); use the complete 40-locale pack below.
- UI languages: 40 browser-selected catalogs with English fallback and RTL
  support, including duration controls, validation errors and loading messages.
- Summary: Stay focused by blocking distracting websites.
- Category: Other (AMO's "My add-on doesn't fit into any of the categories";
  Productivity is not offered in this submission form)
- Platforms: Firefox for desktop (Windows, macOS, Linux), version 140 or newer
- License: MIT
- Homepage: https://github.com/maximtop/website-blocker
- Support: https://github.com/maximtop/website-blocker/issues
- Support email: me@maximtop.dev
- Icon: `src/assets/icons/icon-128.png`
- Reviewer notes: [AMO_REVIEW.md](AMO_REVIEW.md)

## Complete localized listing pack

[STORE_DESCRIPTIONS.md](store/STORE_DESCRIPTIONS.md) is the canonical shared
pack of full descriptions for all 40 locales. Export every locale with
`pnpm store:descriptions`; the resulting files are in `build/store-descriptions/`.
Localized names and summaries come from
`src/_locales/<locale>/messages.json`. The full locale list is in
[README.md](../README.md#translations). Keep the entire pack when preparing
store metadata; preparing files does not publish the listing.

Use the shared copy for the common behavior. This document adds Firefox-specific
platform, Sync, privacy and first-submission details.

## English description

Use the [`en` section of the shared pack](store/STORE_DESCRIPTIONS.md#english-en).

## Privacy policy

Website Blocker: MT does not send your browsing history or block list to the
developer and has no analytics, advertising, or developer-operated backend.

The extension checks website hostnames and reads open-tab addresses inside your
browser to apply your blocking rules. Private windows are included only when you
allow the extension there. It stores the websites you add, their enabled/disabled settings,
optional expiration timestamps and list-order metadata in browser.storage.sync.
Firefox may synchronize these preferences between your devices when Firefox
Sync is enabled; that browser service is controlled by your
Firefox settings and Mozilla's policies.

You can remove entries from the extension's settings page. Expired entries stop
blocking and disappear from the visible list; expiration does not immediately
erase their underlying saved records. The developer has no access to your
stored settings.

If you contact support, the information you choose to send is used to respond to
your request. Contact: me@maximtop.dev.

## Updates to the existing listing

The public listing is [Website Blocker: MT](https://addons.mozilla.org/en-US/firefox/addon/website-blocker-mt/).
AMO published version 1.2.9 on September 15, 2026. Read its current version and
review state before submitting an update; do not resume an old first-submission draft.

Use the manual Deploy Firefox workflow with the Firefox ZIP and matching source
ZIP from one newer GitHub Release. Release 1.2.7 and earlier contain only a
Chrome package; do not upload a Chrome ZIP to AMO. Keep the reviewer notes and
listing fields aligned with the version being submitted, including the locale
pack, timed-blocking behavior and browser sync storage.

Select desktop Firefox only. A draft, a passed validator or a successful upload
is not approval or publication. Use status mode to confirm the review outcome
and record the actual public version. Update feature claims in the public
listing when that version becomes available.
