# 10: Finish a reload of the notes that a save interrupts

**What to build:** A **User** always ends up seeing the **Notes** as they are on the server, also when they save something while the list is reloading. Today a save that finishes during a reload cancels the reload, so an old list can't undo the save, but nothing asks for the list again: what changed elsewhere stays hidden until the next reload, such as coming back to the tab. See "Cache" in the parent spec, `.scratch/notes/spec.md`.

**Blocked by:** 04 (Mark a note important)

**Status:** ready-for-agent

- [ ] When adding, flagging, editing or deleting a **Note** cancels a reload of the list, the list is asked for again once the change is in the cached list; a save that cancels nothing asks for nothing
- [ ] The saved change never flashes back: the list on screen keeps it from the answer on
- [ ] The new reload fails as any reload does: the **Notes** on screen stay
- [ ] Route-level browser tests (MSW) cover: a **Note** added elsewhere shows when a flag is saved during the reload that would have brought it (fails on today's code); the same for adding and for deleting a **Note**; a save with no reload under way sends no list request

## Comments

- Found in the review of 04 and run on `main` after it merged, in a throwaway browser test: one **Note**'s flag got "Note not found", which reloads the list; another's flag was saved before that reload answered; a **Note** added elsewhere didn't show, and no other list request was sent. Adding and deleting use the same cache helper but weren't run. Offered this ticket in the retro after 04, the **User** answered "all of them".
