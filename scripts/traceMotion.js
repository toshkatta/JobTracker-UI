// Follows what a click moves up or down, frame by frame: a capture shows one
// moment, so it can't tell a slide from one that snaps at its end (notes/04).
const TRACE_MS = 1000;
const FRAME_MS = 1000 / 60;
// A move this small is a rounded position, not a snap.
const SNAP_PX = 1;
// How much further a slide may move in a frame than in the one before it.
const SPEED_UP_PX = 4;
const STILL_PX = 0.05;
// Frames without movement that end one movement and let another begin.
const PAUSE_FRAMES = 3;
const MOVEMENTS_SHOWN = 3;

// Starts recording at the next click, and returns the function that waits for
// the recording to end.
export async function startTrace(page) {
  await page.evaluate((traceMs) => {
    const followed = new Map();
    let hasPageChanged = false;

    function readTops(addMove) {
      document.body.querySelectorAll('*').forEach((element) => {
        // Not icons: a spinner's turning isn't movement on the page.
        if (!(element instanceof HTMLElement)) {
          return;
        }
        const top =
          element.getClientRects().length > 0
            ? element.getBoundingClientRect().top + window.scrollY
            : undefined;
        const entry = followed.get(element) ?? { snapped: 0, frames: [] };
        followed.set(element, entry);
        const moved =
          top === undefined || entry.top === undefined ? 0 : top - entry.top;
        entry.top = top;
        addMove(entry, moved);
      });
    }

    // Animations stand still between two frames, so what moves when the page
    // changes there snaps. The changes before one frame are painted as one.
    const observer = new MutationObserver(() => {
      hasPageChanged = true;
      readTops((entry, moved) => {
        entry.snapped += moved;
      });
    });

    function followClick() {
      readTops(() => {});
      observer.observe(document.body, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
      });
      const start = document.timeline.currentTime;
      let previousTime = start;
      function readFrame(time) {
        readTops((entry, slid) => {
          entry.frames.push({
            slid,
            snapped: entry.snapped,
            ms: time - previousTime,
            hasPageChanged,
          });
          entry.snapped = 0;
        });
        hasPageChanged = false;
        previousTime = time;
        if (time - start < traceMs) {
          requestAnimationFrame(readFrame);
          return;
        }
        observer.disconnect();
        window.motionTrace.resolve(
          [...followed].map(([element, { frames }]) => ({
            name: `${element.tagName.toLowerCase()} "${element.textContent.trim().slice(0, 40)}"`,
            frames,
          })),
        );
      }
      requestAnimationFrame(readFrame);
    }

    window.motionTrace = Promise.withResolvers();
    document.addEventListener('click', followClick, {
      capture: true,
      once: true,
    });
  }, TRACE_MS);
  return () => page.evaluate(() => window.motionTrace.promise);
}

// The movements to print, those that jump first, then the longest.
export function describeMotion(trace) {
  const movements = trace.flatMap(({ name, frames }) =>
    splitMovements(frames).map((moves) => ({
      name,
      steps: moves
        .map(
          ({ distance, isJump }) => distance.toFixed(1) + (isJump ? '!' : ''),
        )
        .join(' '),
      distance: sum(moves.map(({ distance }) => distance)),
      // There and back again adds up to no distance.
      travelled: sum(moves.map(({ distance }) => Math.abs(distance))),
      hasJump: moves.some(({ isJump }) => isJump),
    })),
  );
  // What moves together is one movement, named for the outermost element.
  const distinct = new Map(
    movements.toReversed().map((movement) => [movement.steps, movement]),
  );
  return [...distinct.values()]
    .toSorted(
      (a, b) =>
        Number(b.hasJump) - Number(a.hasJump) || b.travelled - a.travelled,
    )
    .slice(0, MOVEMENTS_SHOWN);
}

// Each movement is the frames that moved, with what tells a jump from a slide.
function splitMovements(frames) {
  const movements = [[]];
  let stillFrames = 0;
  // A new slide begins with a page change or a snap, or a frame or two later.
  let isNewSlide = false;
  for (const frame of frames) {
    isNewSlide ||= frame.hasPageChanged;
    if (Math.abs(frame.slid) < STILL_PX && Math.abs(frame.snapped) < STILL_PX) {
      stillFrames += 1;
      continue;
    }
    if (stillFrames >= PAUSE_FRAMES) {
      movements.push([]);
    }
    const movement = movements.at(-1);
    const hasSnapped = Math.abs(frame.snapped) > SNAP_PX;
    movement.push({
      distance: frame.slid + frame.snapped,
      speed: Math.abs((frame.slid / frame.ms) * FRAME_MS),
      hasSnapped,
      isNewSlide,
    });
    stillFrames = 0;
    isNewSlide = hasSnapped;
  }
  return movements
    .filter((movement) => movement.length > 0)
    .map((movement) =>
      movement.map((move, index) => ({
        ...move,
        isJump: isJump({ move, previous: movement[index - 1], movement }),
      })),
    );
}

// The easing curves only slow down, so a slide already under way that gets
// faster jumps, and so does a whole movement in one frame.
function isJump({ move, previous, movement }) {
  const speedBefore = movement.length === 1 ? 0 : previous?.speed;
  const isUnderWay = movement.length === 1 || !move.isNewSlide;
  return (
    move.hasSnapped ||
    (speedBefore !== undefined &&
      isUnderWay &&
      move.speed - speedBefore > SPEED_UP_PX)
  );
}

function sum(numbers) {
  return numbers.reduce((total, number) => total + number, 0);
}
