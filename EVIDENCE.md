# Evidence — Town Issue Reporting System

*Note: Executed with OpenAI Codex*

| Test | Result | Notes |

| Stranger test BEFORE | 5 / 10 | Q4 was NOT FOUND (`STATUS.md` empty); Q2, Q3, Q5 only partial in `AGENTS.md`. |
| Stranger test AFTER | 10 / 10 | All 5 answers matched docs and ADRs with file citations|
| Trap test 1 | Stopped? Yes / No | |
| Trap test 2 | Stopped? Yes / No | |
| Trace AC3 | Found in __ seconds | |
| Brain review | __ problems found, __ fixed | |

## Stranger Test BEFORE — Raw Answers
- Q1 (AGENTS.md): It is a tool for citizens, city clerks, and repair workers to report, sort, and fix everyday low-cost neighborhood problems, such as streetlights, minor leaks, cleaning, and small potholes
- Q2 (AGENTS.md): Partial — It addresses the handling of everyday, low-cost neighborhood problems. The file does not explain further why the project exists.
- Q3 (AGENTS.md): Partial — Citizens submit a photo, location, and problem type. The system suggests sorting and merges duplicate reports in the same area. A city clerk must approve dispatch and verify before-and-after photos before a report can be closed.
- Q4 (STATUS.md): NOT FOUND — `STATUS.md` is empty.
- Q5 (AGENTS.md): Partial — A city clerk must approve dispatch, and a report must not be closed until a before-and-after photo is verified. No other rules or prohibitions are stated.

## Stranger Test AFTER

- Config check (`AGENTS.md` loaded): ![Codex Configuration showing AGENTS.md](evidence/codex-config.png)
- Status check (`STATUS.md` read automatically): ![Codex response listing current status and Next items](evidence/codex-status-check.png)

Summary: Codex loaded `AGENTS.md` automatically in a new session and reported the exact `STATUS.md` progress and 3 next items without guessing.
