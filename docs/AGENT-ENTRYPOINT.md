# Agent entrypoint (MNU Study Hub)

On startup, any agent (Claude Code, Codex, OpenCode) should:

1. Read this file and AGENTS.md.
2. Read the canonical handoff in Obsidian: `C:\Users\Rayko\Obsidian memory\Memory\03 Projects\MNU Study Hub\AGENT-HANDOFF.md` (PROJECT-STATE.md, TASK-QUEUE.md, QA-RESULTS.md, BLOCKERS.md).
3. Run `git status` and `git log --oneline -5` in the repo. Compare with documented progress.
4. Check for active ownership/locks before claiming a task.
5. Select the next unclaimed task from TASK-QUEUE.md.
6. Continue from the last verified checkpoint. Do not merge to main or deploy without Ray's approval.

Fallback if Obsidian is unavailable: this file plus Git history are the source of truth. Do not create divergent handoff copies elsewhere.