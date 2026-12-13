---
name: wrap-step
description: End-of-step checklist: run checks, summarise, update docs, propose a commit
argument-hint: [step number, e.g. 1.4]
disable-model-invocation: true
---

We are finishing step $ARGUMENTS. Do the following in order and report briefly:

1. Run `npm run typecheck`, `npm run lint` and `npm test`. Show me the result. If anything fails, stop and fix it
   with me before continuing.
2. Summarise in five bullets what changed and why, naming the files.
3. Check whether this step involved a real design choice. If so, draft an entry for docs/design-decisions.md and
   ask me to confirm it before writing.
4. Remind me to write my own-words note for this step in docs/interview-notes.md. Do NOT write it for me. Give me
   the five prompts from the template.
5. If the architecture or data model changed, update docs/architecture.md.
6. Tick the finished item in PLAN.md.
7. Propose a conventional-commit message. Do not commit or push unless I say so.
8. Suggest the next step and offer /quiz for this step.
