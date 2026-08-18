# SignPath Foundation - free code signing for Kursor (application prep)

What SignPath gives a qualifying OSS project: a free OV-level code signing
certificate (key stays on their HSM), signing for EXE/MSI/zip, integrated
with GitHub Actions. No more SmartScreen warnings for your users.

## What I cannot do for you (identity steps)

The application is tied to YOUR GitHub account and email:

1. Create the public GitHub repo (e.g. github.com/YOURUSER/kursor) and push
   the Kursor fork source. MFA must be ON for your GitHub account
   (SignPath requires it: github.com/settings/security).
2. Submit the form at https://signpath.org/apply.html - it needs your
   contact email, and they verify by replying to it.
3. Click the email verification when it arrives.

Everything below is ready to paste. (I can drive your browser through all
of this with you watching - just ask.)

## Requirements vs where Kursor stands

| Requirement | Kursor status |
|---|---|
| OSI-approved license, no dual-licensing | MIT (LICENSE in repo) |
| Public repository | needs step 1 above |
| Free download | GitHub Releases (after packaging step) |
| Actively maintained | yes |
| Already released in the form to be signed | publish the unsigned zip first |
| Privacy policy | see below - already true by design |
| Code signing policy on project page | text below |
| MFA for maintainers | your GitHub setting |
| Team roles (authors/reviewers/approvers) | you, you, and you (allowed) |
| No malware / no hacking tools | n/a - it is an editor |

PRIVACY BONUS: because we stripped PostHog, Kursor genuinely makes no
network calls of its own. The only outbound traffic is what the user
configures (their own AI provider keys). That makes the required privacy
statement simply true:

"This program will not transfer any information to other networked systems
unless specifically requested by the user or the person installing or
operating it. AI features send code to the model provider the user
explicitly configures (local Ollama by default - no third party involved)."

## Ready-to-paste application answers

Project / repository URL:
  https://github.com/YOURUSER/kursor

License:
  MIT (OSI-approved). LICENSE file at repository root.

Download / release URL:
  https://github.com/YOURUSER/kursor/releases

Project description:
  Kursor is a free, open-source AI code editor for Windows - a fork of VS
  Code (via the archived Void editor) rebuilt for people who are not
  professional programmers. It runs AI models locally by default (Ollama),
  optionally connects to the user's own cloud API keys, shows live GPU/VRAM
  pressure, and gates autonomous edits behind explicit approval modes.
  Distributed as a Windows zip/installer built by GitHub Actions from the
  public repository.

Code signing policy (put this section on the repo README/home page):

  ## Code signing policy
  Free code signing provided by SignPath.io, certificate by SignPath
  Foundation.
  - Authors / Reviewers / Approvers: https://github.com/YOURUSER
    (single-maintainer project; all external PRs reviewed before merge;
    every signing request approved by the maintainer)
  - What is signed: Windows release artifacts (zip/installer) published on
    GitHub Releases, built by CI from this repository.
  - Privacy: This program will not transfer any information to other
    networked systems unless specifically requested by the user.

## Timeline expectation

Review typically takes 2-4 weeks. After approval: create a SignPath
project, connect the GitHub repo, add their GitHub Actions step to the
void-builder pipeline (already cloned at Kursor-distro\void-builder), and
each release gets a manual approve-to-sign step.

## Meanwhile

Ship the first release unsigned. SmartScreen shows a warning users click
through ("More info" -> "Run anyway"); once SignPath is active, re-sign and
the warning disappears as reputation builds.
