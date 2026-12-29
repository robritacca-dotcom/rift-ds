# Security Policy

This repo holds the design system's source and its documentation site (`SITE_URL` in `scripts/brand.mjs` is the deployment authority), and publishes the package to npm as [`rift-ds`](https://www.npmjs.com/package/rift-ds). If you find a security issue in the site, the components, or the dependency chain, I'd like to hear about it.

## Reporting a vulnerability

Report it privately, through GitHub's private vulnerability reporting: [open a private report](https://github.com/robritacca-dotcom/rift-ds/security/advisories/new) (the repository's Security tab, then "Report a vulnerability"). The report is visible only to you and the maintainer until a fix ships.

Please don't open a public issue, discussion or pull request for a security problem, and don't post the details anywhere public before a fix is out.

A useful report says:

- what is affected: the package (and its version), the site, an API route, or the release and dependency chain
- how to reproduce it, as the shortest steps or proof of concept you have
- what an attacker could do with it

## What to expect

This is a one-maintainer project, so the times below are aims, not a contract.

- **Within 3 days:** a reply that says the report was read.
- **Within 7 days:** a first assessment: whether it is confirmed, what it affects, and what happens next.
- **A fix:** for a confirmed issue in the package, a patched release, aimed at within 30 days and sooner when the issue is serious. A fix to the site ships as soon as it is ready, since `main` is what runs live.
- **Disclosure:** once the fix is out, a GitHub security advisory describes the issue, and credits you unless you would rather it did not.

If a report turns out not to be a vulnerability, the reply says why. There is no bug bounty.

## Supported versions

Only the latest published version of `rift-ds` is supported. A fix ships in the next release and is not backported.

## In scope

- The published package: its components, the chat and app subpaths, and the `rift-ds` command.
- The site and its API routes, the demos and the public MCP endpoint included.
- How the package is built and published: the workflows under `.github/workflows/`, and the dependencies the package and the site ship.

Out of scope: a vulnerability in a dependency with no way to reach it through this project (report it to that project), findings that need a compromised device or browser, and volume-based denial of service against the site.

## How releases are protected

- A release is built and uploaded only by the `Release` workflow, which signs in to npm through Trusted Publishing. No npm token is stored anywhere.
- The workflow can only stage a version. It goes public when the maintainer approves it on npm with two-factor authentication, so a compromised workflow run cannot publish on its own.
- Every version carries a provenance attestation that names the commit and the workflow run it was built from. `npm audit signatures` checks it in your own project.
- Every GitHub Action is pinned to a commit, the release job restores no shared cache, and a new dependency version waits a week before this repo will install it.

If a published version of `rift-ds` ever looks wrong to you (a version with no matching tag in this repository, or one whose provenance does not check out), report it the same way.
