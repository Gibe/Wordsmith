# Wordsmith

[![Downloads](https://img.shields.io/nuget/dt/Umbraco.Community.Wordsmith?color=cc9900)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith/)
[![NuGet](https://img.shields.io/nuget/vpre/Umbraco.Community.Wordsmith?color=0273B3)](https://www.nuget.org/packages/Umbraco.Community.Wordsmith)
[![GitHub license](https://img.shields.io/github/license/Gibe/Wordsmith?color=8AB803)](../LICENSE)

Spelling and grammar checking for Umbraco's backoffice - catch typos and awkward phrasing before
your editors hit publish.

## Screenshots

![Spelling suggestions in the rich text editor](../docs/screenshots/popover.png)

![A site scan with fixes added](../docs/screenshots/report.png)

![Reviewing fixes before they are saved](../docs/screenshots/apply-fixes.png)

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
  with saved report history and an Excel (.xlsx) export for offline review. **Scan changes** rechecks
  only the pages edited since the last report, so repeat scans are quick and use far fewer AI calls.
- **Apply fixes in bulk**: add suggested fixes from the scan results (or a page's Grammar tab),
  review a before/after view, then save - and publish - them without opening each page.
- **Ignore list**: brand names, people's names and jargon can be added to a site-wide list so the
  spell checker stops flagging them - from an "Ignore word" button on any spelling issue, or by
  managing the list in the Wordsmith section. Only administrators can change the list.

## Applying fixes

Spelling and grammar issues that come with a suggestion can be fixed without hand-editing each page.

**From the Scan page**

1. Run **Scan Site** (or open a saved report). Each issue with a suggestion has an **Add fix** button.
   If there are several suggestions, pick one from the dropdown first. To add many at once, use **Add all**
   at the top of the table, or **Add all** on a page's heading row for just that page.
2. A bar at the bottom shows how many fixes you've added ("3 of 7 fixes added"). Use **Clear** to start over.
3. Click **Review and apply**. The overlay shows each page with a **Before** and **After** view of every
   changed field. Click the **x** on a page to leave the whole page out of this apply, or the **x** on a
   field's change to leave out just that field. Anything left out can be put back from the
   "Left out of this apply" list.
4. Choose **Save** or **Save and publish**.

Fixes you leave out are taken off your added list when you save. Cancelling the overlay changes nothing.

**From a page's Grammar tab**

The same **Add fix** flow applies the changes into the page you have open. Nothing is saved until you use
the page's own **Save** or **Save and publish**.

**Good to know**

- Fixes are made as the signed-in user, so Umbraco's normal update and publish permissions apply. If you
  can't update or publish a page, that page is reported as failed and nothing is saved for it.
- **Save and publish** only publishes pages that are **already published**. Drafts stay drafts, and a page
  that has someone else's unpublished changes is saved but not published, so unrelated edits never go live.
- Each page is fetched fresh when the overlay opens, so the text is checked against its current content.
  If it has changed since the scan, the fix is listed as one that can't be applied, with the reason.
- Only non-culture-variant properties are scanned, so only those are fixed.
- A fix that spans formatting (for example half a word in bold) can't be applied automatically, so edit it by hand.
- A saved report in the history is a snapshot and isn't updated by applying fixes. Fixed issues disappear from
  the results you're viewing, and a new scan refreshes the report.

## Scanning only what changed

**Scan Site** checks every page, which is slow and uses an AI call per text field. Once you have a saved
report, **Scan changes** checks only:

- pages edited since that report was made, and
- pages where the AI check failed or timed out last time.

Every other page keeps the issues from the last report, and the result is saved as a new, complete report
(it says "Rechecked 3 of 50 pages"). Pages you fixed with **Apply fixes** count as edited, so the next
**Scan changes** confirms they're clean. Words added to the ignore list since the last report are dropped
from the pages carried over, and deleted pages disappear.

Use **Scan Site** instead after changing your AI profile or style guide, removing a word from the ignore
list, or changing the spelling settings: unchanged pages aren't rechecked, so they won't reflect those changes.

## Installation

Requires Umbraco CMS 17.6 or any later 17.x version. Umbraco 18 and later are not supported yet.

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
Wordsmith simply runs spelling-only, and nothing breaks.

```json
{
  "Wordsmith": {
    "Grammar": {
      "ProfileAlias": "wordsmith-grammar-check",
      "ScanRequestIntervalMs": 1000,
      "ScanMaxConcurrency": 4,
      "ScanRequestTimeoutSeconds": 120,
      "ScanRetryAttempts": 2,
      "ScanRetryDelaySeconds": 3
    }
  }
}
```

- `ProfileAlias`: the Umbraco.AI Profile alias Wordsmith requests. Change this if you want to point
  Wordsmith at a different Profile than its default.
- `ScanRequestIntervalMs`: minimum delay between the *start* of one grammar-provider call and the next during
  a full-site scan, to stay comfortably under whatever rate limit your Connection is subject to.
- `ScanMaxConcurrency`: how many grammar-provider calls a scan may have in flight at once (default 4). A scan
  makes one call per text field and an AI call can take many seconds, so running a few at once is much faster
  than one after another. Set it to `1` to run them strictly one at a time, or lower it if your provider's
  rate limit is tight.
- `ScanRequestTimeoutSeconds`: how long a scan waits for one provider call before giving up on that field
  (default 120, or `0` to wait indefinitely). It's a backstop for a request that has hung, not a speed limit, so
  keep it generous: AI providers can take a minute or more when busy. A field that times out is listed as a
  warning in the report and still gets its spelling check.
- `ScanRetryAttempts`: how many times a scan tries a field again when the provider is busy or can't be reached for
  a moment, such as a "high demand" or rate limit response (default 2, or `0` to switch retrying off). Problems that
  won't fix themselves, like a wrong API key, are not retried.
- `ScanRetryDelaySeconds`: how long to wait before the first retry (default 3). Each further retry waits twice as
  long as the one before.

While a site scan runs, the Scan page shows how many text fields have been checked.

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
