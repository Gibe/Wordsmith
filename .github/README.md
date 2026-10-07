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
- **Grammar and style checking is an optional upgrade, powered by [Umbraco.AI](https://github.com/umbraco/Umbraco.AI)**
  - point it at Google Gemini, OpenAI, Anthropic, or any other Umbraco.AI provider, and it checks
  tone, agreement, punctuation and style issues that a dictionary alone can't catch. Provider
  credentials are configured once in Umbraco.AI's own backoffice settings (shared with any other
  Umbraco.AI-powered package on the site), not stored by Wordsmith itself.
- **In-editor checking**: spelling and grammar issues are underlined directly in the Tiptap rich
  text editor when you click the check button in the toolbar, with a status bar and one-click
  "apply suggestion."
- **Per-document scanning**: a "Grammar" tab on every document lets an editor scan just the page
  they're working on.
- **Site-wide scanning**: the **Wordsmith** section scans every text-bearing property
  across the whole content tree - including text nested inside Block List/Block Grid content -
  with saved report history and an Excel (.xlsx) export for offline review.
- **Ignore list**: brand names, people's names and jargon can be added to a site-wide list so the
  spell checker stops flagging them - from an "Ignore word" button on any spelling issue, or by
  managing the list in the Wordsmith section. Only administrators can change the list.

## Installation

Requires Umbraco CMS 17.5 or later.

```
dotnet add package Umbraco.Community.Wordsmith
```

Restart the site. Spelling checks are active immediately - no further setup needed.

## Configuration

### Grammar provider (via Umbraco.AI)

Grammar/style checking requires [Umbraco.AI](https://github.com/umbraco/Umbraco.AI) plus a
provider package for whichever AI service you want to use:

```
dotnet add package Umbraco.AI
dotnet add package Umbraco.AI.Google    # or Umbraco.AI.OpenAI / Umbraco.AI.Anthropic / etc.
```

Then, as an admin in the backoffice, go to **Settings → AI** and:
1. Create a **Connection** with your provider's API key (e.g. a free
   [Google Gemini key](https://aistudio.google.com/app/apikey) - no credit card required).
2. Create a **Profile** using that Connection, with the alias `wordsmith-grammar-check` (this
   exact alias is how Wordsmith finds it - configurable, see below).

That's it - grammar checking is active immediately, no restart needed. Without a matching Profile,
Wordsmith simply runs spelling-only; nothing breaks.

```json
{
  "Wordsmith": {
    "Grammar": {
      "ProfileAlias": "wordsmith-grammar-check",
      "ScanRequestIntervalMs": 1000
    }
  }
}
```

- `ProfileAlias`: the Umbraco.AI Profile alias Wordsmith requests. Change this if you want to point
  Wordsmith at a different Profile than its default.
- `ScanRequestIntervalMs`: minimum delay between grammar-provider calls during a full-site scan, to
  stay comfortably under whatever rate limit your Connection is subject to. Doesn't affect the
  interactive in-editor check.

### Style guide (optional)

To make grammar and style suggestions follow your house style, give Wordsmith's Profile a
**Context** in Umbraco.AI - one site-wide style guide, written once:

1. In Umbraco.AI's backoffice, create a **Context** and add a text resource describing your style:
   tone of voice, spelling convention (e.g. UK English), words to avoid or prefer, how to refer to
   your products, and so on.
2. Open the `wordsmith-grammar-check` **Profile** and attach that Context to it.

From then on, text that breaks the guide is reported as a **style** issue with a suggestion that
follows it. Without a Context, Wordsmith checks grammar and general style only. The guide is
applied by Umbraco.AI, so it works with any provider, and the same Context can be shared with other
Umbraco.AI features on the site.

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

### Access

The **Wordsmith** section is granted to the Administrators group automatically. For anyone else,
open **Users → User Groups**, edit the group, and add both the **Wordsmith** section and the
**Content** section - Wordsmith's backoffice API requires Content access, so a group with only the
Wordsmith section will see permission errors.

## Contributing

Contributions to this package are most welcome! Please read the
[Contributing Guidelines](CONTRIBUTING.md).

## Acknowledgments

- [WeCantSpell.Hunspell](https://github.com/aarondandy/WeCantSpell.Hunspell) for the in-process
  spelling engine.
- Bundled `en_GB`/`en_US` Hunspell dictionaries - see
  [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md) for full attribution.
- [Umbraco.AI](https://github.com/umbraco/Umbraco.AI) for grammar/style checking - shared AI
  Connections/Profiles infrastructure in the Umbraco backoffice.
- Scaffolded using the community
  [opinionated-package-starter](https://github.com/LottePitcher/opinionated-package-starter)
  template.
