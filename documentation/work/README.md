# Work

What is unfinished, and where each kind of unfinished thing lives.

## At a glance

- **Launch blockers** - the **Launch gate** section of [open work](open-work.md),
  all P1 debt, DR-04–DR-07 and RV-01–RV-04. Execution order and acceptance:
  [first go-live remediation plan](go-live-remediation-plan.md). The DR/RV
  findings are code complete; their remaining work is real-host verification.
- **P1 debt** - [TD-14](tech-debt.md#td-14) legacy import validation. TD-01 is
  resolved and the other P1 items are closed.
- **Deployment P1 blockers** - DR-04, DR-05 and DR-07 in
  [open work](open-work.md#build-and-deployment-review-2026-11): role
  provisioning, monitoring permissions and Studio DNS are implemented and need
  host evidence. DR-06 (explicit deploy tag) is closed.
- **Owner choices** - the resolved directions are in
  [decisions](../reference/decisions.md), plus the remaining content, photo and
  deliverability items under **Owner decisions** in [open work](open-work.md).
  O-006 and O-010 are ratified.
- **Platform migration** - split `apps` into `platform` (shared multi-project
  backend, database inside platform), `web` (thin TanStack SSR/BFF), and later
  `infrastructure`, with lightweight `standards` and evolving `design`; archive
  `apps` after the split checkpoint. The interface contract and inventory are
  the next step; plan, locked decisions and work packages:
  [backend platform migration plan](backend-platform-migration-plan.md).

| Register | Holds | Use it when |
| --- | --- | --- |
| [Open work](open-work.md) | actionable tasks grouped by horizon | you need the next thing to do |
| [Technical debt](tech-debt.md) | structural debt with severity, status and next action | you need to judge risk or plan a cleanup |
| [Decisions](../reference/decisions.md) | adopted direction and open questions | a task is blocked on a choice |
| [Migration](migration.md) | legacy replacement phases, data method, cutover | you are planning or executing a cutover |
| [History](../history/README.md) | frozen reviews and completed plans | you need evidence, not a task list |

## The rules

1. **One home per item.** A debt item is not repeated in open work; an open
   question is not repeated in either. Link instead.
2. **A finding keeps its ID.** `R01`, `W-02`, `RS-A1` and friends stay in the
   history document with a disposition; the live register uses its own `TD-*`
   ID and cites the source.
3. **Code-complete is not done.** An item that needs an environment check stays
   open as `[verify]` until the check passes.
4. **Owner decisions are recorded, not coded.** Put the question under **Owner
   decisions**, keep the proposed direction in decisions, and leave the code
   unchanged until the owner confirms.
5. **No TODO/FIXME markers.** A new comment that says "fix later" is a missing
   entry in one of these registers.

## Review rhythm

- **Before a release:** check the launch gate and every P1 debt item.
- **Weekly / when picking up work:** read open work top to bottom; remove what is
  stale, split what is too large, and confirm blocked items still have an owner.
- **After a focused pass:** annotate the source findings, close the register
  entries, and add any follow-up to open work.
- **After a decision:** move the `O-*` question to **Closed questions** in
  decisions, then update or remove the dependent work item.
