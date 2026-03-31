# Grounds Control Notes

## Can Do
- Run SvelteKit scaffolding.
- Local filesystem database structure configured.
- Kanban board dynamically reads from filesystem.
- Barista orchestrator (`daemon.ts`) manages ticket lifecycle, delegation, and state advancement.
- Employees and Agents follow the standard `.gemini/` convention (`.gemini/agents/` and `.gemini/skills/`).
- Tool Development lane (`5-tool-development`) is managed by Grace (Technical Lead).
- Grace orchestrates sub-tasks for Skyler (Web Apps), Charlie (CLI Tools), and Quinn (Testing).
- Researcher (Alex) proposes the simplest tool solution; Grace's team builds it in the `sandbox/` directory.
- Casey has been reassigned to Graphics & Video Engineering for the image generation phase.
- Orchestrator (Barista) skips the tool development lane if Alex determines no tool is needed.
- 8-bit office renders employees by parsing YAML frontmatter from Markdown files.
- Filesystem advisory locking mechanism (`.lock` files) to prevent race conditions.
- Human intervention handling (APPROVE/DENY) in the orchestrator.

## Can't Do
- Currently no AI API connection is implemented (mocked state advancement).
- No actual plugin architecture built yet.
- Frontend does not auto-refresh when the daemon changes files in the backend.

## Want To Do
- Enhance the 8-bit CSS office with actual moving sprites.
- Build the 8-bit CSS office.
- Create Kanban board linked to filesystem.
- Setup daemon to process filesystem tickets.
- Add Plugin system.
- Wire up an LLM API to write social media scripts during orchestration.

## Quirks
- Since the database is a filesystem, changes need to be polled or watched carefully to avoid race conditions.
- Sveltekit page requires a manual refresh to see daemon updates (temporarily).