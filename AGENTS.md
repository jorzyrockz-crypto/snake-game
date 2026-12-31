# Agent instructions

## Skill triggers (user preference)

- When the user says **"research"** (or asks to research/investigate a broad
  topic), load `.agents/skills/deep-research/SKILL.md` and follow it.
- When the user says **"redesign"** (or asks to redesign a screen/page/UI),
  load `.agents/skills/gemini-frontend-design/SKILL.md` and follow it.

Mentioning a skill by name (`deep-research` / `gemini-frontend-design`) also
activates it. The full skill texts live in `.agents/skills/<name>/SKILL.md`;
read the relevant file before starting such a task.
