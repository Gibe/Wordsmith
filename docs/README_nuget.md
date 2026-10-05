# Wordsmith

[![Downloads](https://img.shields.io/nuget/dt/Umbraco.Community.Wordsmith?color=cc9900)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith/)
[![NuGet](https://img.shields.io/nuget/vpre/Umbraco.Community.Wordsmith?color=0273B3)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith)
[![GitHub license](https://img.shields.io/github/license/djevy/wordsmith?color=8AB803)](https://github.com/djevy/wordsmith/blob/main/LICENSE)

Spelling and grammar checking for Umbraco's backoffice - catch typos and awkward phrasing before
your editors hit publish.

- **Spelling checks work out of the box**, with zero setup - powered by an in-process Hunspell
  dictionary, no external service or API key required.
- **Grammar and style checking is an optional upgrade**: bring your own API key for Google Gemini,
  OpenAI, or Anthropic, configured entirely from the backoffice - no code or server access needed.
  Gemini has a genuine free tier with no credit card required.
- **Check as you type**, right in the rich text editor, with inline underlines and suggested
  fixes.
- **Scan a single page** from its own "Grammar" tab, or **scan the whole site** from a dashboard in
  the Content section, with saved report history and Excel export.

## Installation

Add the package to an existing Umbraco website (v17+) from NuGet:

```
dotnet add package Umbraco.Community.Wordsmith
```

Restart the site. Spelling checks are active immediately - no further configuration needed.

## Enabling grammar checking

1. Log in to the backoffice as an admin and go to **Content → Content Quality** dashboard.
2. Under **Grammar Provider Settings**, choose a provider (Gemini, OpenAI, or Anthropic) and paste
   in your API key.
3. Click **Save**. Grammar/style checking is active immediately, no restart required.

Don't have a key yet? [Get a free Google Gemini API key](https://aistudio.google.com/app/apikey) -
no credit card needed.

Prefer to configure it via `appsettings.json` instead (e.g. for automated deployments)? See the
[GitHub README](https://github.com/djevy/wordsmith#configuration) for the equivalent config
section.

## Third-party licenses

This package bundles Hunspell dictionary files (en_GB under LGPL-3.0, en_US under a permissive
BSD-style license) and depends on WeCantSpell.Hunspell (MPL/LGPL/GPL tri-licensed). See
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for full attribution and license details.
