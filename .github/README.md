# Wordsmith

[![Downloads](https://img.shields.io/nuget/dt/Umbraco.Community.Wordsmith?color=cc9900)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith/)
[![NuGet](https://img.shields.io/nuget/vpre/Umbraco.Community.Wordsmith?color=0273B3)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith)
[![GitHub license](https://img.shields.io/github/license/djevy/wordsmith?color=8AB803)](../LICENSE)

Spelling and grammar checking for Umbraco's backoffice - catch typos and awkward phrasing before
your editors hit publish.

## Features

- **Spelling checks work out of the box**, with zero setup - powered by an in-process
  [Hunspell](https://github.com/aarondandy/WeCantSpell.Hunspell) dictionary (bundled `en_GB`/`en_US`
  wordlists). No external service, no API key, no server to run.
- **Grammar and style checking is an optional, bring-your-own-key upgrade** - point it at Google
  Gemini, OpenAI, or Anthropic, and it checks tone, agreement, punctuation and style issues that a
  dictionary alone can't catch. Configurable entirely from the backoffice (admin-only), no code or
  file access required. Gemini has a genuine free tier with no credit card needed.
- **In-editor checking**: spelling and grammar issues are underlined directly in the Tiptap rich
  text editor as you type, with a status bar and one-click "apply suggestion."
- **Per-document scanning**: a "Grammar" tab on every document lets an editor scan just the page
  they're working on.
- **Site-wide scanning**: a dashboard under the Content section scans every text-bearing property
  across the whole content tree - including text nested inside Block List/Block Grid content -
  with saved report history and an Excel (.xlsx) export for offline review.

## Installation

Requires Umbraco CMS 17 or later.

```
dotnet add package Umbraco.Community.Wordsmith
```

Restart the site. Spelling checks are active immediately.

## Configuration

### Grammar provider (recommended: via the backoffice)

Log in as an admin, go to **Content → Content Quality**, and use the **Grammar Provider Settings**
panel to choose a provider and paste in an API key. This is stored (encrypted) in Umbraco's own
database and takes effect immediately, no restart needed - ideal for site owners without access to
the codebase.

### Grammar provider (alternative: via appsettings.json)

For automated/scripted deployments, configure it in config instead. This is used as a fallback
only when nothing has been saved via the backoffice UI:

```json
{
  "Wordsmith": {
    "GrammarProvider": {
      "Provider": "Gemini",
      "ApiKey": "your-api-key-here",
      "Model": null,
      "TimeoutSeconds": 20,
      "ScanRequestIntervalMs": 1000
    }
  }
}
```

- `Provider`: `None` (default), `Gemini`, `OpenAi`, or `Anthropic`.
- `ApiKey`: required unless `Provider` is `None`.
- `Model`: optional - omit to use a sensible per-provider default (currently
  `gemini-3.5-flash-lite`, `gpt-4o-mini`, `claude-haiku-4-5`).
- `ScanRequestIntervalMs`: minimum delay between grammar-provider calls during a full-site scan, to
  stay comfortably under free-tier rate limits. Doesn't affect the interactive in-editor check.

### Spelling

Optional, only needed to change the defaults:

```json
{
  "Wordsmith": {
    "Spelling": {
      "DefaultCulture": "en-GB",
      "SupportedCultures": ["en-GB", "en-US"],
      "MaxSuggestions": 5
    }
  }
}
```

## Contributing

Contributions to this package are most welcome! Please read the
[Contributing Guidelines](CONTRIBUTING.md).

## Acknowledgments

- [WeCantSpell.Hunspell](https://github.com/aarondandy/WeCantSpell.Hunspell) for the in-process
  spelling engine.
- Bundled `en_GB`/`en_US` Hunspell dictionaries - see
  [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md) for full attribution.
- Scaffolded using the community
  [opinionated-package-starter](https://github.com/LottePitcher/opinionated-package-starter)
  template.
