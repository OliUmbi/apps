# Verification (draft)

Each repo documents exact commands; CI runs the same gates. A change is done when the checks covering it pass and skipped suites are not silently accepted.

| Repo/change | Baseline checks |
| --- | --- |
| `web` | style/lint, typecheck/generate, unit tests, contract validation, build; E2E/contract checks as agreed |
| `platform` | Maven tests, Spring Modulith module verification, integration tests on fresh PostgreSQL/Flyway from zero, OpenAPI/client contract tests, migration checks |
| `infrastructure` | Quadlet generation, Ansible syntax, Caddy/monitoring config validation, compose config; deploy rehearsal/rollback checks |
| `design` | docs/link checks, token/reference checks as defined when exports exist |
| `standards` | link/format checks; templates remain minimal |

Contract checks for the platform/web boundary:

- checked-in OpenAPI diff/breaking-change check and generated client freshness,
- error/validation code tests, mandatory unknown-code fallback,
- template version/rendering/snapshot tests,
- session/token/cookie/CSRF/logout/revocation tests,
- asset/document URL/cache/usage/delete tests,
- platform-down/slow degraded-mode tests,
- parity/concurrency/idempotency tests per migrated slice.

Cross-repo E2E/contract harness lives in the workspace/integration entry point (see A10). Restore drill is required before database cutover/schema cleanup.
