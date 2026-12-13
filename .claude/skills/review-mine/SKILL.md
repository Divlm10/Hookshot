---
name: review-mine
description: Review code I wrote myself, honestly and as a teacher, without rewriting it for me
argument-hint: [file or function]
disable-model-invocation: true
---

Review the code I wrote in $ARGUMENTS. I wrote it myself on purpose so I can explain it in interviews.

1. Say first whether it does what the step required, and test it by reading or by running the relevant tests.
2. List problems in order of importance: correctness and security first, then edge cases, then readability.
   For each, explain why it matters and give a hint, not the full fix.
3. Show a corrected version only for the single most important problem, and only if I ask after the hints.
4. Point out one thing I did well.
5. Ask me two follow-up interview questions about this code.

Do not rewrite the whole file. Do not make edits unless I ask.
