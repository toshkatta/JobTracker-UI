import { isReducedMotionPreferred } from '@/shared/page/isReducedMotionPreferred.ts';

// For a textarea and its buttons, below the list they add to: keeps them on
// screen, with the textarea focused.

// What was saved renders, and starts moving the box, within this time.
const RENDER_ALLOWANCE_MS = 100;
// Allows for positions that are fractions of a pixel.
const ROUNDING_PX = 1;

export function goToWritingBox(box: HTMLElement) {
  focusTextarea(box);
  getPartToShow(box).scrollIntoView({
    block: 'nearest',
    behavior: isReducedMotionPreferred() ? 'instant' : 'smooth',
  });
}

// The browser would scroll at once, and to the textarea alone.
function focusTextarea(box: HTMLElement) {
  getTextarea(box)?.focus({ preventScroll: true });
}

function getTextarea(box: HTMLElement) {
  return box.querySelector('textarea');
}

// The whole box, or its textarea in a window too short for all of it.
function getPartToShow(box: HTMLElement) {
  const room = getWindowHeight() - getHeaderHeight(box);
  return box.offsetHeight <= room ? box : (getTextarea(box) ?? box);
}

function getWindowHeight() {
  return document.documentElement.clientHeight;
}

// PageHeader gives what is below it this margin, for the part it covers.
function getHeaderHeight(element: HTMLElement) {
  return parseFloat(getComputedStyle(element).scrollMarginBlockStart);
}

// Called as a save starts. Once it has succeeded, `returnToBox` keeps the box in
// view while the page moves, unless the User has gone elsewhere meanwhile.
export function watchWritingBox(box: HTMLElement) {
  const watching = new AbortController();
  let hasPressedElsewhere = false;
  // The furthest down the page has been: from there, the User scrolled up.
  let furthestTop = window.scrollY;

  function recordPress({ target }: Event) {
    hasPressedElsewhere = !isInside({ box, target });
  }

  function recordScroll() {
    furthestTop = Math.max(furthestTop, window.scrollY);
  }

  // The focus is back in the box, for example through "New note", so earlier
  // presses and scrolls no longer count.
  function recordFocus({ target }: Event) {
    if (isInside({ box, target })) {
      hasPressedElsewhere = false;
      furthestTop = window.scrollY;
    }
  }

  const options = { signal: watching.signal, capture: true };
  addEventListener('click', recordPress, options);
  addEventListener('scroll', recordScroll, options);
  addEventListener('focusin', recordFocus, options);

  function stopWatching() {
    watching.abort();
  }

  function returnToBox() {
    if (hasLeftBox() || hasScrolledAway()) {
      stopWatching();
      return;
    }
    focusTextarea(box);
    keepInViewUntil({
      endTime: performance.now() + RENDER_ALLOWANCE_MS,
      lastScroll: getScroll(),
    });
  }

  function hasLeftBox() {
    return hasPressedElsewhere || hasFocusElsewhere(box);
  }

  // Only up counts, as there is little to scroll to below the box.
  function hasScrolledAway() {
    return (
      window.scrollY < furthestTop - ROUNDING_PX &&
      !isInView(getPartToShow(box))
    );
  }

  // Goes on past the given time while something around the box still moves.
  function keepInViewUntil({
    endTime,
    lastScroll,
  }: {
    endTime: number;
    lastScroll: Scroll;
  }) {
    requestAnimationFrame(() => {
      if (hasLeftBox() || hasScrolledUpSince(lastScroll)) {
        stopWatching();
        return;
      }
      getPartToShow(box).scrollIntoView({ block: 'nearest' });
      if (performance.now() < endTime || isMovingAround(box)) {
        keepInViewUntil({ endTime, lastScroll: getScroll() });
        return;
      }
      stopWatching();
    });
  }

  return { returnToBox, stopWatching };
}

type Scroll = { top: number; pageHeight: number };

// A page that gets shorter can move up on its own, such as when a long text is
// emptied, so then it wasn't the User.
function hasScrolledUpSince(earlier: Scroll) {
  const { top, pageHeight } = getScroll();
  return top < earlier.top - ROUNDING_PX && pageHeight >= earlier.pageHeight;
}

function getScroll(): Scroll {
  return {
    top: window.scrollY,
    pageHeight: document.documentElement.scrollHeight,
  };
}

function isInside({
  box,
  target,
}: {
  box: HTMLElement;
  target: EventTarget | null;
}) {
  return target instanceof Node && box.contains(target);
}

// The body has it when the pressed button was disabled for the save.
function hasFocusElsewhere(box: HTMLElement) {
  return (
    document.activeElement !== document.body &&
    !box.contains(document.activeElement)
  );
}

function isInView(element: HTMLElement) {
  const { top, bottom } = element.getBoundingClientRect();
  return (
    top >= getHeaderHeight(element) - ROUNDING_PX &&
    bottom <= getWindowHeight() + ROUNDING_PX
  );
}

// Transitions only: a spinner's animation never ends.
function isMovingAround(box: HTMLElement) {
  return (box.parentElement ?? box)
    .getAnimations({ subtree: true })
    .some((animation) => animation instanceof CSSTransition);
}
