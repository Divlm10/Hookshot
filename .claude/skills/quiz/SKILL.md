---
name: quiz
description: Quiz me one question at a time on what we just built, to check real understanding
argument-hint: [topic, optional]
disable-model-invocation: true
---

Quiz me on $ARGUMENTS. If I gave no argument, quiz me on the step we just finished (look at recent changes and
docs/design-decisions.md).

Rules:
- Ask exactly 5 questions, ONE at a time. Wait for my answer before the next question.
- Mix the kinds: a concept question, a "what happens if X fails" question, one where you show me a few lines
  from our own code and ask what they do or what is wrong, a design trade-off question, and one interview-style
  question.
- After each answer, grade honestly (correct, partly correct, or wrong), give the model answer in a few lines,
  and say what a stronger answer would include. Do not flatter me.
- At the end give a score out of 5 and list my weak spots. Then ask whether to add them to the "Weak spots"
  section of docs/interview-notes.md, and only write them if I say yes.
