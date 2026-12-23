# Security Policy

## Report a vulnerability privately

Do not report security problems in public issues, discussions, or pull requests.

Use GitHub's private vulnerability reporting:

1. Go to https://github.com/rninej/NeutralWire/security/advisories/new
2. Describe the problem, the affected URL or file, and how to reproduce it.
3. Include any proof-of-concept details or logs that help us verify it.

If private reporting is unavailable, open a minimal public issue that only asks the maintainer for a private contact channel. Do not include vulnerability details in that issue.

## What to include

- A short summary of the issue and its impact.
- Steps to reproduce, or a proof of concept.
- The affected component, route, or version/commit.
- Any suggested fix, if you have one.

## What to expect

- We aim to acknowledge reports within 3 working days.
- We will investigate and tell you if we need more information.
- Please allow us time to fix the issue before publishing details.
- We will credit reporters in the fix notes unless you ask to stay anonymous.

## Scope

This policy covers the NeutralWire codebase and the live site at https://neutralwire.org. Third-party services (for example Vercel, Firebase, Resend, AI providers) should be reported to their own security teams unless the issue is caused by how NeutralWire uses them.

## Secrets

Do not commit API keys, service account JSON, admin password hashes, or other secrets. If you find a secret in the repository, report it privately using the link above.
