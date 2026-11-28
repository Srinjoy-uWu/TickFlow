# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| Latest stable | ✅ |
| Previous minor | ✅ Security fixes only |
| Older versions | ❌ |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

If you discover a security vulnerability, please open a [GitHub Security Advisory](https://github.com/Srinjoy-uWu/TickFlow/security/advisories/new) or send a private report to the maintainers.

Please include:
- A description of the vulnerability
- Steps to reproduce the issue
- Potential impact
- Any suggested fix (optional)

We will acknowledge your report within 48 hours and aim to release a patch within 7 days for critical issues.

## Scope

Security considerations particularly relevant to TickFlow:

- **API key storage** — LLM API keys are stored locally in an encrypted SQLite field. They are only sent to the official API endpoints of the respective providers (OpenAI, Anthropic, Google).
- **Local data** — All task data is stored locally. TickFlow makes no outbound network connections except for LLM API calls when explicitly triggered by the user.
- **No telemetry** — TickFlow does not collect any usage data or analytics.
