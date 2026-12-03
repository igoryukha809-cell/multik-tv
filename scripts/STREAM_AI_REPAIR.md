# Stream auto-diagnostics and self-audit

The repository includes two available diagnostic tools:

- `scripts/stream_autorepair.py` checks the Render health endpoint, HLS playlist, and up to five recent media segments.
- `scripts/self_improving_agent.py` runs bounded repository checks: Python compilation, shell syntax, JSON parsing, unit tests, and Docker Compose validation. It writes a local `self-audit-report.json` report.

## Scheduled diagnostics

`.github/workflows/stream-runtime-autodiagnostics.yml` runs on a schedule and can also be started manually from GitHub Actions. Check the workflow summary to see the latest diagnostic result.

## Safety and deployment

The self-audit tool does not silently rewrite source code or deploy changes. Review code changes before merging them. A successful repository check is not proof that the public stream is playing; verify the actual player and HLS output separately.

The AI repair script previously referenced in this document is not present in the repository, so no OpenAI API key is required for the currently available checks.
