# DESIGN.md: the tower

The whole app is one skyscraper. You start in the lobby and work your way up. Every lesson is a
floor, every learning day is a lit window, every finished unit is a deal toy on your desk. The
interview is at the top. A new screen has to answer one question first: **where in the building
is this?**

| Screen | Place in the building |
| --- | --- |
| Welcome, sign-in | In front of the tower |
| Onboarding | Lobby and reception |
| Learn | The tower from outside, cut open |
| Lesson | In the elevator. Right answer: it goes up |
| Unit finished | At your desk, with a new deal toy |
| Streak | The facade at night, one window per day |
| Profile | Your office, deal toys on the shelf |
| Interview | The top floor, with a view |
| Arena | The trading floors: your desk, one floor per quiz, prize banners on the facade |
| Paywall | The key card for all floors |

## Rules
1. **Flat and solid.** Plain color areas, hard edges, thick frames. No blur, no glow, no glass (only the system tab bar keeps it), no
   drop shadows for depth. Allowed gradients: the sky, lit windows.
2. **Thickness shows what it is.** Keys (buttons) have a visible lower edge and go down when
   pressed. Rooms have a stone slab under them. Nothing floats without a reason.
3. **Light means progress.** Warm lamp light is only for: done, current, today. Never as
   decoration. Dark windows are what is still to come.
4. **The crew works here.** Crew members stand behind a desk, in a window or on a floor. Never on
   an empty background. One per screen, two at the most (celebrations may show three).
5. **One main button per screen**, in the `cta` color.
6. **Function first.** A label, an answer or a price is never hidden by the picture. On small
   phones (375 x 667) the picture shrinks first.

## Color
All colors come from `src/theme`. Never write a hex value for interface parts in a screen.
- `colors.*` interface: `bg`, `surface` (cards), `text`, `textMuted`, `primary` (links, selection),
  `cta` (main button). Light and dark.
- `skin.*` materials: `steel` (header bars, plates, facade, white text on it), `steelSoft` (dark
  windows), `stone` (slabs, frames), `wood` and `woodDark` (elevator, desks). Same in light and dark.
- `SKY[phase]`, `WALLS`, `LAMP`, `LAMP_ROOM`, `LAMP_INK`, `DISPLAY_*`, `DESK` in `src/theme/tower.ts`.
  Text on walls, lamp light and stone is always `LAMP_INK`, in dark mode too.
- The four color themes (Tower, Aurora, Ocean, Emerald) change `colors` and `skin`, never shapes.
- Right is green (`success`), wrong is red (`danger`), always with an icon and words as well.
- Every new pair of text and background needs WCAG AA (4.5:1). `tests/palettes.test.ts` checks it.

## Sky
`<Sky>` follows the learner's clock: day from 6, evening from 17, night from 21. Dark mode is always
night. Text on the upper sky uses `SKY[phase].ink`. The streak facade is always at night.

## Type
- Display, title and h2: Josefin Sans Bold, like the letters on an old elevator panel. `<Text>` sets
  it. Russian and Chinese use the system font, because Josefin has no letters for them.
- Everything else: system font (Dynamic Type works).
- Do not set `fontWeight` on display, title or h2. Sentence case. No all-caps headlines.

## Shape
- Corners: plates and rooms 4, cards 8 to 10, keys fully round. Frames 5 to 8 wide.
- Cards have a 2 pt border and no shadow. Do not put cards inside cards.
- Touch targets are at least 44 pt.

## Parts (`src/components/tower`)
`Sky`, `Crew`, `Plate` (door sign), `FloorDisplay` (amber elevator display, numbers and very short
states only), `WindowView` (window with the city), `Facade` (windows per day), `Desk`, `Plant`,
`DealToy`, `Floor`, `Building`. Use them before drawing something new.

## Motion
- The elevator is the main gesture: 1.1 s, slow start, slow stop. Up means progress, never down.
- Lights go on in 0.5 s. Keys go down in 70 ms.
- Wrong answer: the cabin rattles briefly. It does not fall.
- One big movement per moment. Nothing loops except the current goal and a crew member's idle clip.
- Reduce motion: everything jumps to its end state, nothing is lost.

## Streak
A lit window is a day with at least one lesson, blue is a frozen day, dark is a missed or coming day.
The flame stays as the small sign for the number of days (stats bar, milestones).

## Deal toys
One per finished unit, always the same shape and color for that unit (`toyFor`). They are earned
only by learning, never bought.

## Empty, loading, error
- **Empty:** a dark or empty room, one crew member with `think`, one sentence, one button.
- **Loading:** the elevator display with three dots, or a plain spinner in a small area. No
  skeleton bars.
- **Error:** the elevator is stuck. Say what happened and what to do, with a retry button. Never
  blame the learner, no jokes about lost data or payments.
- **Locked:** dark windows and a lock. Tapping rattles the floor.
- **Offline:** learning still works, so only the affected part shows a notice.

## Words
Short and concrete, from the building where it helps: "To my floor", "The light is on". One such
phrase per screen is enough. Buttons say what happens. Prices, legal and account texts stay plain.
All texts go through `src/i18n/ui` in all eight languages.
