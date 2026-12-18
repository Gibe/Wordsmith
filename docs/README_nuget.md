# Wordsmith

[![Downloads](https://img.shields.io/nuget/dt/Umbraco.Community.Wordsmith?color=cc9900)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith/)
[![NuGet](https://img.shields.io/nuget/vpre/Umbraco.Community.Wordsmith?color=0273B3)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith)
[![GitHub license](https://img.shields.io/github/license/Gibe/Wordsmith?color=8AB803)](https://github.com/Gibe/Wordsmith/blob/main/LICENSE)

Spelling and grammar checking for Umbraco's backoffice - catch typos and awkward phrasing before
your editors hit publish.

- **Spelling checks work out of the box**, with zero setup - powered by an in-process Hunspell
  dictionary, no external service or API key required.
- **Grammar and style checking is an optional upgrade, powered by [Umbraco.AI](https://github.com/umbraco/Umbraco.AI)**:
  configure a Connection (your AI provider's API key) and a Profile once in Umbraco.AI's own
  backoffice settings - shared with any other Umbraco.AI-powered package on the site.
- **Check from the toolbar**, right in the rich text editor, with inline underlines (dotted red
  for spelling, blue for grammar) and suggested fixes.
- **Scan a single page** from its own "Grammar" tab, or **scan the whole site** from the Wordsmith
  section, with saved report history and Excel export.
- **Apply fixes in bulk**: add suggestions from the scan results (one by one, or all at once), review a
  before/after view, then save or save and publish - see the
  [GitHub README](https://github.com/Gibe/Wordsmith#applying-fixes).
- **Quick rescans**: "Scan changes" rechecks only pages edited since the last report, saving time and AI calls.
- **Ignore words** (brand names, people, jargon) site-wide, so the spell checker stops flagging them.
  Administrators manage the list in the Wordsmith section.

## Screenshots

![Spelling suggestions in the rich text editor](https://raw.githubusercontent.com/Gibe/Wordsmith/main/docs/screenshots/popover.png)

![A site scan with fixes added](https://raw.githubusercontent.com/Gibe/Wordsmith/main/docs/screenshots/report.png)

![Reviewing fixes before they are saved](https://raw.githubusercontent.com/Gibe/Wordsmith/main/docs/screenshots/apply-fixes.png)

## Installation

Add the package to an existing Umbraco website (17.6 or any later 17.x version) from NuGet:

```
dotnet add package Umbraco.Community.Wordsmith
```

Restart the site. Spelling checks are active immediately - no further configuration needed.

## Enabling grammar checking

1. Add [Umbraco.AI](https://github.com/umbraco/Umbraco.AI) plus a provider package, e.g.:
   ```
   dotnet add package Umbraco.AI
   dotnet add package Umbraco.AI.Google
   ```
2. As an admin in the backoffice, go to **Settings → AI**, create a **Connection** with your
   provider's API key, then a **Profile** using it, aliased `wordsmith-grammar-check`.

Don't have a key yet? [Get a free Google Gemini API key](https://aistudio.google.com/app/apikey) -
no credit card needed.

To have suggestions follow your house style, attach an Umbraco.AI **Context** (your style guide) to
that Profile - see the GitHub README for the steps.

See the [GitHub README](https://github.com/Gibe/Wordsmith#configuration) for the full
configuration options (e.g. using a different Profile alias).

## Access

The **Wordsmith** section is granted to the Administrators group automatically. To give another
group access, add both the **Wordsmith** and **Content** sections to it under
**Users → User Groups** - Wordsmith's backoffice API requires Content access.

## Third-party licenses

This package bundles Hunspell dictionary files (en_GB under LGPL-3.0, en_US under a permissive
BSD-style license) and depends on WeCantSpell.Hunspell (MPL/LGPL/GPL tri-licensed). See
[THIRD-PARTY-NOTICES.md](https://github.com/Gibe/Wordsmith/blob/main/THIRD-PARTY-NOTICES.md) for full attribution and license details.
