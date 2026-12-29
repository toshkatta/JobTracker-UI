# 25: A typed date is never saved as another day

**What to build:** A date typed with numbers is read day first, and one that can't be read is refused with a message instead of being changed or dropped. **Start here:** today a wrong **Applied On** is saved without a word.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

## Today

Tried in the running app, in the create and edit forms (2026-12-30, browser at UTC+2). Text that isn't in the fixed format goes to JavaScript's own date reading. When that fails too, the last date that could be read stays, even one from half the text. Typed key by key:

| Typed | Becomes |
| ----- | ------- |
| `01.12.2026` | 12 Jan 2026, 00:00 |
| `01/12/2026 09:30` | 12 Jan 2026, 09:30 |
| `31 Feb 2026, 09:30` | 3 Mar 2026, 09:30 |
| `1 Dec 26, 09:30` | the year 26 |
| `1 Dec 2026, 9.30am` | 1 Dec 2026, 00:00 |
| `2026-12-01` | 1 Dec 2026, 02:00, read as UTC |
| `yesterday`, over a date | the old date comes back, with no error, and is submitted |
| `15.12.2026`, in an emptied field | an empty field, with no error until submitting |

Picking today in the calendar keeps the time the field had: at 00:13, over `2 Nov 2026, 21:15`, it filled in today at 21:15, which the time list greys out. "Can't be later than now." came only on submitting.

## Decisions

- **Dates read**, day first, in the viewer's time zone: `2 Dec 2026`, `2 December 2026`, `2.12.2026`, `2/12/2026` and `2026-12-02`. Leading zeros, upper or lower case and spaces around the text don't matter.
- **Time**: `09:30` or `9:30`, 24-hour, after a space, a comma or both. Without one it is 00:00, as for "2 Dec 2026" today.
- **Year**: four digits, or two for 20xx. A year before 1970 can't be read.
- Anything else can't be read, including a day the month lacks, an unknown time, and a time the clocks skip in spring. Nothing is guessed and no part is dropped.
- **Unreadable text stays in the field**, and its error shows on leaving the field or pressing Enter. **Applied On**: the form's own "Enter when you applied, like 2 Dec 2026, 09:30." A range's "From" and "To", which may be empty: "Enter a date, like 2 Dec 2026, 09:30.", which keeps Apply from applying. The error stands under its own end, and a refused Apply moves the focus there: today a range always focuses "To".
- The form can tell an unreadable end from an empty one. "Clear" and pressing a preset also remove unreadable text and its error.
- Moving from the field into its own calendar isn't leaving it; leaving both is, even with the calendar open.
- A readable date is shown in the fixed format on leaving the field, so the **User** sees how it was read.
- A picked moment later than now, where the field doesn't allow one, becomes now, rounded down to the minute.

## Written rules this changes

- `.scratch/job-applications/spec.md`, "Shared date-time field": the fixed format is the only one it names for typing.
- `.scratch/design/spec.md`, "Date-time range field": its errors.

## Acceptance criteria

- [ ] The picker and the form read the same text the same way, while typing too: the calendar never shows a day the form wouldn't save
- [ ] Every row of the table under "Today" gives the day typed, or the error, and nothing else is sent
- [ ] Enter on unreadable text with the calendar open closes the calendar, shows the error and picks nothing
- [ ] An error goes as soon as the text can be read or, in a range, is cleared
- [ ] Typing a date later than now, or a reversed range, still gives today's own errors
- [ ] An **Applied On** nobody touched still goes back exactly as the API sent it
- [ ] Every way to fill the field is tried, as `docs/ui-behaviour.md`, "Forms", asks: picking, typing, clearing, Enter and leaving it
- [ ] Both specs say so
- [ ] Unit tests: each format with and without a time; one- and two-digit days, months and hours; 29 Feb in a leap year and in another; two-digit years; 1969 and 1970; 24:00 and 23:60; a skipped hour, in a named time zone; each row of the table
- [ ] Browser tests, in the form and in a range: `01.12.2026` is sent as 1 December; unreadable text over a date, typed and pasted, shows the error, keeps the text and sends nothing; an unreadable "From" gets the focus on Apply, and "Clear" empties it; picking today never fills in a later time (fixed clock)

## Comments

From a design critique of the add and edit form, the detail page and the login and register pages (2026-12-30), whose findings the **User** went through. Sends no new kind of request.

Chosen while planning: the list of formats, the oldest year and the range's message.
