# Third-party notices

Wordsmith (this repository) is licensed under the [MIT License](LICENSE). It bundles or depends
on the following third-party components, each under its own license. This file exists to satisfy
the attribution/notice requirements of those licenses.

## WeCantSpell.Hunspell (NuGet dependency)

- **What**: the in-process spelling engine (`Services/Spelling/HunspellSpellCheckService.cs`
  wraps it). Consumed as an unmodified NuGet package reference - its source is not bundled in
  this repository.
- **License**: tri-licensed MPL 1.1 / LGPL 2.1+ / GPL 2.0+ (ported from the original Hunspell
  project, which carries the same tri-license). As a consumer, Wordsmith relies on the **MPL**
  option: MPL is file-level copyleft and does not require or affect the license of code that
  merely depends on it via a package reference, which is the only way this library is used here.
- **Source**: https://github.com/aarondandy/WeCantSpell.Hunspell

## en_GB Hunspell dictionary (bundled)

- **What**: `src/Wordsmith/Dictionaries/en_GB.dic` / `en_GB.aff` - the British English spelling
  dictionary used by the spelling engine. Bundled as plain-text data files, not compiled into any
  assembly.
- **License**: **LGPL-3.0**. Full license text is included alongside the files at
  `src/Wordsmith/Dictionaries/LICENSE-en_GB.txt`.
- **Author / source**: David Bartlett, Andrew Brown, Marco A.G. Pinto -
  https://github.com/marcoagpinto/aoo-mozilla-en-dict
- **Compliance notes**: the dictionary is shipped as separate, unmodified, plain-text data files
  (not linked into or compiled with any binary), so a Wordsmith install can freely inspect,
  modify, or replace them - satisfying the LGPL's requirement that users be able to modify and
  relink the licensed component. This aggregation does not extend the LGPL to the rest of the
  MIT-licensed Wordsmith codebase.

## en_US Hunspell dictionary (bundled)

- **What**: `src/Wordsmith/Dictionaries/en_US.dic` / `en_US.aff` - the American English spelling
  dictionary.
- **License**: a permissive, BSD-style license (not GPL/LGPL) - redistribution, use, and
  modification are permitted for any purpose provided the copyright notice is retained. Full
  attribution/license text is included alongside the files at
  `src/Wordsmith/Dictionaries/LICENSE-en_US.txt`.
- **Primary copyright holder**: Kevin Atkinson (2000–2018), incorporating material from SCOWL,
  Geoff Kuenning's Ispell, the WordNet database (Princeton University), and several public-domain
  word lists (Moby Words II, UK English Wordlist, 12Dicts, ENABLE).
- **Source**: https://github.com/LibreOffice/dictionaries (en/README_en_US.txt)

## Summary

| Component | License | Bundled or referenced? | Action taken |
|---|---|---|---|
| WeCantSpell.Hunspell | MPL/LGPL/GPL tri-license | NuGet reference only | Documented here; relying on the MPL option, which imposes no obligations on this repo's own license |
| en_GB dictionary | LGPL-3.0 | Bundled data files | Full license text shipped alongside the files; attribution given above |
| en_US dictionary | Permissive/BSD-style | Bundled data files | Full attribution text shipped alongside the files; copyright notice preserved |

None of the above requires Wordsmith itself to be relicensed away from MIT - the dictionary files
are used as unmodified, replaceable data (satisfying LGPL's core condition), and the Hunspell
library is used only via an ordinary package reference (not modified or redistributed as source).
