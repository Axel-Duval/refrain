# Security policy

## Supported versions

Only the latest version on the `main` branch (and the image `ghcr.io/axel-duval/refrain:latest`) receives security fixes.

## Reporting a vulnerability

**Do not open a public issue** for a security vulnerability.

Use GitHub's private reporting: the [Security](https://github.com/Axel-Duval/refrain/security) tab of the repository, then "Report a vulnerability".

Please include:

- a description of the vulnerability and its impact;
- steps to reproduce it (version or commit, configuration, requests);
- a suggested fix, if you have one.

You will get an acknowledgment within a week.
Refrain is maintained in its author's spare time: the time to fix depends on severity, but serious vulnerabilities are handled first.
Once the fix is released you may disclose the vulnerability publicly, and you will be credited if you wish.

## Scope

In scope: sign-in through OpenID Connect and sessions, isolation between accounts, song import from a web address (only the supported sites may be reached), the songs kept on the device, and the Docker image.

Deployment reminders: serve the application over HTTPS behind a reverse proxy, with an https `PUBLIC_URL`, as soon as it is reachable from outside the machine.
Never publish the OIDC client secret or the `refrain.db` database.
