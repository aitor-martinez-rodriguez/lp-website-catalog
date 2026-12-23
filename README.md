# LP Website Catalog

[![License: All Rights Reserved](https://img.shields.io/badge/License-All_Rights_Reserved-lightgrey.svg)](LICENSE)

The published catalog of Aitor Martínez's landing pages and websites, served by
GitHub Pages at [lpc.aitormartinez.com](https://lpc.aitormartinez.com). Its
content is generated: do not edit it here.

## Table of Contents

- [Overview](#overview)
- [GitHub Pages](#github-pages)
- [Publishing](#publishing)
- [License](#license)

## Overview

| Branch     | Holds                                                            |
|------------|------------------------------------------------------------------|
| `main`     | This README and the LICENSE.                                     |
| `gh-pages` | The site: `dist/catalog` of the workspace, as one orphan commit. |

The source is the private workspace `aitor-martinez-rodriguez/lp-website-workspace`.
Its build workflow runs `tools/scripts/publish-pages.mjs` from
`innki-tech/lp-website-tools`, which replaces `gh-pages` with a single commit
holding the catalog plus `CNAME`, `.nojekyll`, `build.json` and `404.html`. A
hand edit on `gh-pages` is lost on the next publish, and a tip without
`.nojekyll` or without a `CNAME` naming the domain stops the publish until it
is replaced with `--adopt`.

## GitHub Pages

| Setting       | Value                                                                            |
|---------------|----------------------------------------------------------------------------------|
| Source        | Deploy from a branch: `gh-pages`, `/ (root)`, in Terraform                       |
| Custom domain | `lpc.aitormartinez.com`, in Terraform; Enforce HTTPS ticked by hand              |
| DNS           | `lpc` CNAME to `aitor-martinez-rodriguez.github.io`, DNS only, in Terraform      |
| Deploy key    | Write access, made in Terraform, held by the workspace as `GIT_PAGES_DEPLOY_KEY` |

The Pages site, the deploy key, its secret and the DNS records live in
`innki-tech/iac-terraform` (root `aitor-martinez`). In this repository's
Settings, Pages, change only Enforce HTTPS: Terraform sets the custom domain,
and it would neither see nor undo a change to the source.

## Publishing

Every push to the workspace's `main` that rebuilds `dist/` publishes the catalog.
To publish another revision, run from the workspace:

```bash
node tools/scripts/publish-pages.mjs --push --rev <commit>
```

> **No build after a publish:** GitHub may not build a branch pushed with a deploy
> key. Re-run the latest "pages build and deployment" run in this repository's
> Actions tab: it deploys the current tip of `gh-pages`.

## License

All rights reserved: see [LICENSE](LICENSE). The portal code of the catalog comes
from `innki-tech/lp-website-tools` under the Mozilla Public License 2.0.
