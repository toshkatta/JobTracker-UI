// Captures a page of the running dev server in the light and the dark theme,
// for checking a changed screen in both. HELP below lists every option.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { STATUS_CODES } from 'node:http';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';

import { DEMO_EMAIL, DEMO_PASSWORD } from './demoData.js';
import { describeMotion, startTrace } from './traceMotion.js';

const DEV_SERVER_URL = 'http://localhost:5173';
const OUTPUT_DIR = resolve('.screenshots');
const THEMES = ['light', 'dark'];
const USAGE =
  'Usage: npm run screenshot -- <path> [--login | --demo] [--hold <api-path>] [--fail <api-path>] [--no-answer <api-path>] [--empty <api-path>] [--answer <api-path>=<status>[,<header>:<value>]...]... [--set <field>=<value>]... [--fill <label>=<value>]... [--click <role>:<name>]... [--press <key>]... [--scroll <px>]... [--wait-for-load] [--trace-motion] [--mid-transition] [--reduced-motion] [--touch] [--scrollbars] [--allow-crash] [--width <px>] [--height <px>] [--text-size <px>] [--hover <role>:<name> | --focus <role>:<name> | --only <role>:<name>] [--side-by-side] [--help]';
const HELP = `${USAGE}

Captures <path> on the dev server (${DEV_SERVER_URL}) in the light and the dark
theme into .screenshots/, emptied first. Delete it once the check is done.
Warns when elements still change size a second after a capture, such as a
popup that keeps growing, which one capture can't show, when an input is too
narrow for its text, and when the page scrolls sideways or content outside a
modal reaches past its column. Fails, quoting the error, when the page shows
"Something went wrong".

  --hover <role>:<name>   Capture the area around that element while hovered,
  --focus <role>:<name>   or focused: a tooltip, a popup, a focus ring.
  --only <role>:<name>    Capture just that element, however tall, after any
                          --fill, --click and --press: one section of a long
                          page, whose whole capture is too tall to read, such as
                          "region:Textarea" of /style-guide. In a modal whose
                          fields scroll, only what fits there shows. Not with
                          --hover, --focus, --scroll or --mid-transition.
  --login                 Log in as the dev account (docs/development.md) first,
                          for a page only a logged-in User can see.
  --demo                  Log in as the demo account \`npm run seed:demo\` fills,
                          for a page that needs data, such as the list.
  With --login or --demo, /job-applications/first in <path> or an <api-path>
  stands for the account's newest Job Application, so
  --hold PUT:/api/job-applications/first holds saving it.
  <api-path> is a path such as /api/job-applications, for every method, or
  one method's, such as DELETE:/api/job-applications/<id>. A * stands for any
  one part, such as an id: PUT:/api/job-applications/first/notes/*. A path no
  request matched is an error: the picture wouldn't show the state asked for.

  --hold <api-path>       Leave requests to that path unanswered: a loading state.
  --fail <api-path>       Answer them with a 503.
  --no-answer <api-path>  Refuse their connection, as when the server can't be
                          reached. --fail and --no-answer wait out the app's
                          retries, so the load error state is captured.
  --empty <api-path>      Answer loads with no results, such as a list with
                          nothing in it, nothing matching its filters, or no
                          Notes.
  --answer <api-path>=<status>[,<header>:<value>]...
                          Answer with that status and a problem+json body, such
                          as /api/auth/web/login=429,Retry-After:42. Repeatable.
  --set <field>=<value>   Show that value in every record the page loads with
                          that field, such as company=<a long name> or
                          salary=null; in a list, in the first and then every
                          other one, beside those that keep their own.
                          Repeatable. Saves and deletes are refused, because
                          a save could store the value; use --hold or --answer
                          to capture one.
  --fill <label>=<value>  Type into the field with that label. Repeatable.
  --click <role>:<name>   Press that element once the page has loaded, such as a
                          button that shows a toast. Repeatable.
                          --fill, --click, --press and --scroll run in the
                          order given, so a form in a modal a --click opens can
                          be filled.
                          With a modal open, --fill, --click, --hover,
                          --focus and --only look inside it first.
  --press <key>           Press that key where the focus is, by its Playwright
                          name, such as Tab, ArrowDown or Shift+Tab. Shows the
                          focus outline a User on a keyboard sees; --focus after
                          a --click shows none, as after a mouse. Captures the
                          window, as after a --click. After a --scroll, a key
                          that scrolls the page fails. Repeatable.
  --scroll <px>           Scroll the page down and capture the window rather than
                          the whole page: what sticks, and what scrolls under
                          it. Stops at the page's end. Repeatable. An element
                          reached after it must be fully in view there.
  --wait-for-load         Capture the page the last --click loads, such as a
                          reload. Routes from --hold, --fail, --no-answer,
                          --empty, --answer and --set still apply.
  --trace-motion          Print how far what the last --click moves goes up or
                          down in each frame, and warn when it jumps rather
                          than slides. A ! marks each frame that jumped.
  --mid-transition        Capture the view transition the last --click starts,
                          such as a filter change, stopped halfway: what is
                          drawn over what then, which no test can see. That
                          --click comes last, without --hover, --focus,
                          --wait-for-load or --trace-motion.
  --reduced-motion        Capture with prefers-reduced-motion set.
  --touch                 Capture as a touch screen, where CSS sees \`hover: none\`
                          and \`pointer: coarse\`: what looks or measures
                          different under a finger. --click taps instead of
                          clicking. A narrow --width alone still has a mouse,
                          with its smaller buttons and fields; the script
                          prints a note then.
                          Not with --hover.
  --scrollbars            Show scrollbars, which take up width as they do for a
                          User with a mouse, to see what narrows or wraps
                          beside one. Other captures, and the browser tests,
                          hide them.
  --allow-crash           Capture the "Something went wrong" screen on purpose,
                          instead of failing.
  --width <px>            The window's width (default 1280), for a layout below
                          a breakpoint.
  --height <px>           The window's height (default 720), for what stays in
                          view in a short one, such as a modal's buttons.
  --text-size <px>        The browser's text size (default 16), as a User who
                          needs larger text sets it: what wraps, is cut off or
                          runs off the page then.
  --side-by-side          Save one image with the light theme on the left and
                          the dark one on the right, instead of two.
  --help                  Print this.

Example: npm run screenshot -- / --login --fail /api/auth/web/logout --click "button:Log out"`;

// The local dev account (docs/development.md). It is registered on the
// first --login and reused after that, so local data doesn't fill up with
// throwaway Users.
const DEV_ACCOUNT = {
  email: 'dev@example.com',
  password: 'correct-horse-battery',
};
const DEMO_ACCOUNT = { email: DEMO_EMAIL, password: DEMO_PASSWORD };

// Longer than any open delay (a tooltip's is 100 ms), so whatever the state
// opens has started before the capture waits for its animations to end.
const SETTLE_MS = 1000;
// The design's breakpoint below which a window is a phone's.
const PHONE_BREAKPOINT_PX = 640;
// Room around the element for a tooltip or a popup beside it.
const MARGIN_PX = 160;
// Twice the pixels, so small text in a close-up is readable.
const CLOSE_UP_SCALE = 2;
// The waits between TanStack Query's three default retries of a failed load
// (1, 2 and 4 seconds); the network goes idle during them.
const RETRY_WAITS_MS = 7000;
const DEFAULT_VIEWPORT = { width: 1280, height: 720 };
// In <path>, stands for the account's newest Job Application.
const FIRST_JOB_APPLICATION = '/job-applications/first';
// The heading of the app's error screen (src/app/ErrorScreen.tsx).
const CRASH_TITLE = 'Something went wrong';
// A paged answer with no results, as the API sends one.
const EMPTY_PAGE = {
  content: [],
  page: { size: 12, number: 0, totalElements: 0, totalPages: 0 },
};

const { values, positionals, tokens } = parseArgs({
  allowPositionals: true,
  tokens: true,
  options: {
    hover: { type: 'string' },
    focus: { type: 'string' },
    only: { type: 'string' },
    login: { type: 'boolean', default: false },
    demo: { type: 'boolean', default: false },
    hold: { type: 'string' },
    fail: { type: 'string' },
    'no-answer': { type: 'string' },
    empty: { type: 'string' },
    answer: { type: 'string', multiple: true, default: [] },
    set: { type: 'string', multiple: true, default: [] },
    fill: { type: 'string', multiple: true, default: [] },
    click: { type: 'string', multiple: true, default: [] },
    press: { type: 'string', multiple: true, default: [] },
    scroll: { type: 'string', multiple: true, default: [] },
    'wait-for-load': { type: 'boolean', default: false },
    'mid-transition': { type: 'boolean', default: false },
    'trace-motion': { type: 'boolean', default: false },
    'reduced-motion': { type: 'boolean', default: false },
    touch: { type: 'boolean', default: false },
    scrollbars: { type: 'boolean', default: false },
    'allow-crash': { type: 'boolean', default: false },
    width: { type: 'string' },
    height: { type: 'string' },
    'text-size': { type: 'string' },
    'side-by-side': { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
});
if (values.help) {
  console.log(HELP);
  process.exit(0);
}
const [givenPath] = positionals;
const state = readState(values);
// The element a capture is cut down to; null for an argument with no role.
const onlyTarget =
  values.only === undefined ? undefined : readTarget(values.only);
const clicks = values.click.map(readTarget);
const answers = values.answer.map(readAnswer);
const newValues = values.set.map(readNewValue);
const fills = values.fill.map(readFill);
const scrolls = values.scroll.map(readScroll);
const STEP_READERS = {
  fill: readFill,
  click: readTarget,
  press: (key) => ({ key }),
  scroll: readScroll,
};
// Every --fill, --click, --press and --scroll, in the order given.
const steps = tokens
  .filter(({ kind, name }) => kind === 'option' && name in STEP_READERS)
  .map(({ name, value }) => ({ kind: name, ...STEP_READERS[name](value) }));
const viewport = readViewport(values);
const textSize = readTextSize(values['text-size']);
// Who --login or --demo logs in as; undefined for a logged-out capture.
const account = values.demo
  ? DEMO_ACCOUNT
  : values.login
    ? DEV_ACCOUNT
    : undefined;
if (
  givenPath === undefined ||
  (values.login && values.demo) ||
  !givenPath.startsWith('/') ||
  (usesFirstJobApplication() && account === undefined) ||
  state === null ||
  // A finger can't hover.
  (values.touch && state?.action === 'hover') ||
  onlyTarget === null ||
  (onlyTarget !== undefined &&
    (state !== undefined || values['mid-transition'] || scrolls.length > 0)) ||
  clicks.includes(null) ||
  (values['wait-for-load'] && clicks.length === 0) ||
  (values['trace-motion'] &&
    (clicks.length === 0 || values['wait-for-load'])) ||
  // The capture shows the transition the last click starts, held still: a trace
  // would find nothing moving, and a page load would discard it.
  (values['mid-transition'] &&
    (steps.at(-1)?.kind !== 'click' ||
      values['wait-for-load'] ||
      values['trace-motion'] ||
      state !== undefined)) ||
  scrolls.includes(null) ||
  answers.includes(null) ||
  newValues.includes(null) ||
  fills.includes(null) ||
  viewport === null ||
  textSize === null ||
  [
    values.hold,
    values.fail,
    values['no-answer'],
    values.empty,
    ...answers.map((answer) => answer?.apiPath),
  ].some(
    (apiPath) =>
      apiPath !== undefined &&
      !readApiRoute(apiPath).pathname.startsWith('/api/'),
  )
) {
  console.error(USAGE);
  process.exit(1);
}

// The element to put in a state, from `--hover button:Delete`; undefined for a
// whole-page capture, null for arguments that make no sense.
function readState({ hover, focus }) {
  if (hover !== undefined && focus !== undefined) {
    return null;
  }
  const action = hover !== undefined ? 'hover' : 'focus';
  const target = hover ?? focus;
  if (target === undefined) {
    return undefined;
  }
  const element = readTarget(target);
  return element === null ? null : { action, ...element };
}

// The role and name from `button:Delete`; null when there is no role.
function readTarget(target) {
  const separator = target.indexOf(':');
  if (separator < 1) {
    return null;
  }
  return {
    role: target.slice(0, separator),
    name: target.slice(separator + 1),
  };
}

// The path, status and headers from `/api/auth/web/login=429,Retry-After:42`;
// null when the status isn't an HTTP status or a header has no name.
function readAnswer(answer) {
  const separator = answer.indexOf('=');
  if (separator < 1) {
    return null;
  }
  const [status, ...headers] = answer.slice(separator + 1).split(',');
  const parsedHeaders = headers.map(readHeader);
  if (STATUS_CODES[status] === undefined || parsedHeaders.includes(null)) {
    return null;
  }
  return {
    apiPath: answer.slice(0, separator),
    status: Number(status),
    headers: Object.fromEntries(parsedHeaders),
  };
}

// The name and value from `Retry-After:42`; null when there is no name.
function readHeader(header) {
  const separator = header.indexOf(':');
  return separator < 1
    ? null
    : [header.slice(0, separator), header.slice(separator + 1)];
}

// The default window with the sides from `--width 375` and `--height 450`; null
// when one isn't a whole number of pixels.
function readViewport({
  width = String(DEFAULT_VIEWPORT.width),
  height = String(DEFAULT_VIEWPORT.height),
}) {
  return [width, height].every((side) => /^[1-9][0-9]*$/.test(side))
    ? { width: Number(width), height: Number(height) }
    : null;
}

// The pixels from `--text-size 20`; undefined for the browser's own size, null
// when it isn't a whole number of pixels.
function readTextSize(size) {
  if (size === undefined) {
    return undefined;
  }
  return /^[1-9][0-9]*$/.test(size) ? Number(size) : null;
}

// The label and value from `Email=dev@example.com`; null when there is no
// label.
function readFill(fill) {
  const separator = fill.indexOf('=');
  if (separator < 1) {
    return null;
  }
  return { label: fill.slice(0, separator), value: fill.slice(separator + 1) };
}

// The field and text from `company=Acme`; null when there is no field.
function readNewValue(option) {
  const pair = readFill(option);
  return pair === null ? null : { field: pair.label, text: pair.value };
}

// The distance from `400`; null when it isn't a whole number of pixels.
function readScroll(distance) {
  return /^[1-9][0-9]*$/.test(distance) ? { distance: Number(distance) } : null;
}

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// A failure with a message that already says what to do: an element to put in
// a state isn't on the page (such as a toggle named for the other theme), or
// the dev account can't log in.
class ExplainedError extends Error {}

// Registers the dev account unless it already exists (409).
async function ensureDevAccount(request) {
  const response = await request
    .post(new URL('/api/auth/register', DEV_SERVER_URL).href, {
      data: DEV_ACCOUNT,
    })
    .catch(() => undefined);
  if (response?.status() !== 201 && response?.status() !== 409) {
    const answer = response ? `status ${response.status()}` : 'no answer';
    throw new ExplainedError(
      `--login couldn't register ${DEV_ACCOUNT.email} (${answer}); is the backend running?`,
    );
  }
}

// Logs in through the login page. The refresh cookie from the login keeps the
// session across the page load that follows.
async function logIn(page) {
  await page.goto(new URL('/login', DEV_SERVER_URL).href, {
    waitUntil: 'networkidle',
  });
  await page.getByRole('textbox', { name: 'Email' }).fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page
    .getByRole('banner')
    .getByText(`Signed in as ${account.email}`, { exact: true })
    // Only in the page: a narrow window hides it behind the menu button.
    .waitFor({ state: 'attached' })
    .catch(() => {
      throw new ExplainedError(
        account === DEMO_ACCOUNT
          ? `--demo couldn't log in as ${account.email}; run npm run seed:demo first.`
          : `--login couldn't log in as ${account.email}.`,
      );
    });
}

// Loads the page to capture. A held request never lets the network go idle,
// so with --hold the page gets SETTLE_MS instead: longer than the spinner's
// delay, so a delayed spinner has appeared.
async function openPage(page) {
  // First, because the route added last answers first: --hold and the like win.
  if (newValues.length > 0) {
    newValues.forEach(({ field }) => unsetFields.add(field));
    await page.route((url) => url.pathname.startsWith('/api/'), fulfillChanged);
  }
  if (values.hold !== undefined) {
    await routeApi(page, values.hold, () => {});
  }
  if (values.fail !== undefined) {
    await routeApi(page, values.fail, (route) =>
      route.fulfill({ status: 503 }),
    );
  }
  if (values['no-answer'] !== undefined) {
    await routeApi(page, values['no-answer'], (route) =>
      route.abort('connectionrefused'),
    );
  }
  if (values.empty !== undefined) {
    // Only loads: a save would go through to the API.
    const { pathname } = readApiRoute(values.empty);
    await routeApi(page, `GET:${pathname}`, fulfillEmpty);
  }
  for (const { apiPath, status, headers } of answers) {
    await routeApi(page, apiPath, (route) =>
      route.fulfill({
        status,
        headers: { 'Content-Type': 'application/problem+json', ...headers },
        // The app branches on the status, never on the title.
        body: JSON.stringify({
          title: STATUS_CODES[status],
          status,
          detail: 'Answered by npm run screenshot',
        }),
      }),
    );
  }
  await page.goto(new URL(path, DEV_SERVER_URL).href, {
    waitUntil: values.hold === undefined ? 'networkidle' : 'load',
  });
  if (values.fail !== undefined || values['no-answer'] !== undefined) {
    await page.waitForTimeout(RETRY_WAITS_MS);
    await page.waitForLoadState('networkidle');
  }
  if (
    account !== undefined ||
    values.hold !== undefined ||
    values.fail !== undefined ||
    values['no-answer'] !== undefined
  ) {
    await page.waitForTimeout(SETTLE_MS);
  }
}

// Empties the API's own answer: some lists come as a page, some as an array.
async function fulfillEmpty(route) {
  const response = await route.fetch();
  const answer = await response.json();
  await route.fulfill({ json: Array.isArray(answer) ? [] : EMPTY_PAGE });
}

// A save could store a --set value over the real one, so none gets through.
async function fulfillChanged(route) {
  const method = route.request().method();
  const { pathname } = new URL(route.request().url());
  if (pathname.startsWith('/api/auth/')) {
    return route.fallback();
  }
  if (method !== 'GET') {
    refusedRequests.add(`${method}:${pathname}`);
    return route.abort();
  }
  const response = await route.fetch();
  const answer = await response.json().catch(() => undefined);
  if (!response.ok() || answer === undefined) {
    return route.fulfill({ response });
  }
  return route.fulfill({ response, json: changeRecords(answer) });
}

function changeRecords(answer) {
  if (Array.isArray(answer)) {
    // Every other one, to show a changed record beside an unchanged one.
    return answer.map((record, index) =>
      index % 2 === 0 ? changeRecord(record) : record,
    );
  }
  return Array.isArray(answer.content)
    ? { ...answer, content: changeRecords(answer.content) }
    : changeRecord(answer);
}

function changeRecord(record) {
  const changes = newValues.filter(({ field }) => field in record);
  changes.forEach(({ field }) => unsetFields.delete(field));
  return {
    ...record,
    ...Object.fromEntries(
      changes.map(({ field, text }) => [
        field,
        readLike({ current: record[field], text }),
      ]),
    ),
  };
}

// `2024` is text for a company and a number for a salary.
function readLike({ current, text }) {
  if (typeof current === 'string') {
    return text;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function checkSet(theme) {
  if (refusedRequests.size > 0) {
    throw new ExplainedError(
      `--set refused ${[...refusedRequests].join(' and ')} in the ${theme} theme, because a save could store the value shown; add --hold or --answer for it.`,
    );
  }
  if (unsetFields.size > 0) {
    throw new ExplainedError(
      `No record the API answered has the field ${[...unsetFields].join(' or ')} in the ${theme} theme, so --set changed nothing.`,
    );
  }
}

// Routes the requests an API-path option names: `/api/x` for every method,
// `DELETE:/api/x` for one, so a failed delete leaves the page's GET alone.
async function routeApi(page, option, handle) {
  const { method, pathname } = readApiRoute(option);
  unmatchedApiPaths.add(option);
  await page.route(
    (url) => matchesPath({ pathname: url.pathname, pattern: pathname }),
    (route) => {
      if (method !== undefined && route.request().method() !== method) {
        return route.fallback();
      }
      unmatchedApiPaths.delete(option);
      return handle(route);
    },
  );
}

// Whether a request's path is the one an option names, any `*` part aside.
function matchesPath({ pathname, pattern }) {
  const parts = pathname.split('/');
  const patternParts = resolveFirst(pattern).split('/');
  return (
    parts.length === patternParts.length &&
    patternParts.every((part, index) => part === '*' || part === parts[index])
  );
}

function checkApiPathsMatched(theme) {
  if (unmatchedApiPaths.size > 0) {
    throw new ExplainedError(
      `No request matched ${[...unmatchedApiPaths].join(' or ')} in the ${theme} theme, so nothing was held or answered for it; any --click sent its request to the backend.`,
    );
  }
}

function readApiRoute(option) {
  const match = /^([A-Z]+):(.*)$/u.exec(option);
  return match === null
    ? { method: undefined, pathname: option }
    : { method: match[1], pathname: match[2] };
}

// The element an option such as `--click` names: inside the topmost open modal
// when there is one, since the page behind it is inert; otherwise the first on
// the page.
async function findElement(page, { role, name }, theme) {
  const inModal = page
    .locator('dialog:modal')
    .last()
    .getByRole(role, { name, exact: true })
    .first();
  const element =
    (await inModal.count()) > 0
      ? inModal
      : page.getByRole(role, { name, exact: true }).first();
  if ((await element.count()) === 0) {
    throw new ExplainedError(
      `No ${role} named "${name}" on ${path} in the ${theme} theme.`,
    );
  }
  return element;
}

async function fillField(page, { label, value }, theme) {
  // A button can have the same name, such as "New note".
  const fields = page.locator('input, textarea');
  const inModal = page
    .locator('dialog:modal')
    .last()
    .getByLabel(label, { exact: true })
    .and(fields)
    .first();
  const field =
    (await inModal.count()) > 0
      ? inModal
      : page.getByLabel(label, { exact: true }).and(fields).first();
  if ((await field.count()) === 0) {
    throw new ExplainedError(
      `No field labelled "${label}" on ${path} in the ${theme} theme.`,
    );
  }
  await field.fill(value);
}

async function pressKey(page, { key }) {
  try {
    await page.keyboard.press(key);
  } catch (error) {
    throw new ExplainedError(`--press ${key} failed: ${error.message}`);
  }
  await page.waitForTimeout(SETTLE_MS);
}

async function scrollPage(page, { distance }, theme) {
  const moved = await page.evaluate((y) => {
    const before = window.scrollY;
    window.scrollBy(0, y);
    return window.scrollY - before;
  }, distance);
  if (moved === 0) {
    throw new ExplainedError(
      `--scroll ${distance} moved nothing on ${path} in the ${theme} theme: the page is too short, already at its end, or behind a modal.`,
    );
  }
  await page.waitForTimeout(SETTLE_MS);
}

// Runs what reaches an element after a --scroll, and fails when that scrolled
// the page, as the capture then wouldn't show what was asked for.
async function reachWithoutScrolling({ page, theme, reach }) {
  const getScrollY = () => page.evaluate(() => window.scrollY);
  const before = await getScrollY();
  await reach();
  if ((await getScrollY()) !== before) {
    throw new ExplainedError(
      `Reaching an element after --scroll on ${path} scrolled the page in the ${theme} theme: it isn't fully in view there. Choose another distance or element.`,
    );
  }
}

// Stops the next view transition halfway. Returns the function that fails
// when none was stopped, so a capture never shows the page at rest instead.
async function holdNextTransition(page, theme) {
  // Eased, a change is nearly done at half its time.
  await page.addStyleTag({
    content:
      '::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-timing-function: linear !important; }',
  });
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      transition.ready
        .then(() => {
          const animations = document
            .getAnimations()
            .filter(({ effect }) =>
              effect.pseudoElement?.startsWith('::view-transition'),
            );
          animations.forEach((animation) => {
            animation.pause();
            animation.currentTime = animation.effect.getTiming().duration / 2;
          });
          window.heldAnimationCount = animations.length;
        })
        // The browser skipped the transition: nothing was held.
        .catch(() => {});
      return transition;
    };
  });
  return async function checkTransitionHeld() {
    if (!(await page.evaluate(() => window.heldAnimationCount > 0))) {
      throw new ExplainedError(
        `The last --click on ${path} started no view transition in the ${theme} theme, or the browser skipped it, so --mid-transition had nothing to stop.`,
      );
    }
  };
}

// Each step in the order given. With --wait-for-load, the last click also waits
// for the page it loads to settle.
async function runSteps(page, theme) {
  const lastClick = steps.findLastIndex(({ kind }) => kind === 'click');
  const firstScroll = steps.findIndex(({ kind }) => kind === 'scroll');
  for (const [index, step] of steps.entries()) {
    const isScrolled = firstScroll !== -1 && index > firstScroll;
    const runInput = { fill: fillField, press: pressKey }[step.kind];
    if (runInput !== undefined) {
      const reach = () => runInput(page, step, theme);
      await (isScrolled
        ? reachWithoutScrolling({ page, theme, reach })
        : reach());
      continue;
    }
    if (step.kind === 'scroll') {
      await scrollPage(page, step, theme);
      continue;
    }
    const isLoadingClick = values['wait-for-load'] && index === lastClick;
    const loaded = isLoadingClick ? page.waitForEvent('load') : undefined;
    const element = await findElement(page, step, theme);
    if (isScrolled) {
      // A trial scrolls as a click does but presses nothing: what a real click
      // does, such as a filter change, may scroll the page.
      await reachWithoutScrolling({
        page,
        theme,
        reach: () => pressElement({ element, isTrial: true }),
      });
    }
    const endTrace =
      values['trace-motion'] && index === lastClick
        ? await startTrace(page)
        : undefined;
    const checkTransitionHeld =
      values['mid-transition'] && index === lastClick
        ? await holdNextTransition(page, theme)
        : undefined;
    await pressElement({ element });
    if (endTrace !== undefined) {
      printMotion({ movements: describeMotion(await endTrace()), theme });
    }
    if (loaded !== undefined) {
      await loaded;
      await page.waitForLoadState('networkidle');
    }
    await page.waitForTimeout(SETTLE_MS);
    await checkTransitionHeld?.();
  }
}

// A click would reach the page as a mouse's, even on the emulated touch screen.
function pressElement({ element, isTrial = false }) {
  const options = { trial: isTrial };
  return values.touch ? element.tap(options) : element.click(options);
}

function printMotion({ movements, theme }) {
  console.log(
    movements.length === 0
      ? `Nothing moved up or down in the ${theme} theme.`
      : `Moved in the ${theme} theme, in px per frame:`,
  );
  for (const { name, distance, steps, hasJump } of movements) {
    console.log(`  ${name}: ${distance.toFixed(1)} in all: ${steps}`);
    if (hasJump) {
      console.warn('  Warning: it jumps: a ! marks each frame that did.');
    }
  }
}

// Whether <path> or an <api-path> names FIRST_JOB_APPLICATION.
function usesFirstJobApplication() {
  return [
    givenPath,
    values.hold,
    values.fail,
    values['no-answer'],
    values.empty,
    ...answers.map((answer) => answer?.apiPath),
  ].some((option) => option?.includes(FIRST_JOB_APPLICATION));
}

// The account's newest Job Application, through the API.
async function findFirstJobApplicationId(request) {
  const login = await request
    .post(new URL('/api/auth/web/login', DEV_SERVER_URL).href, {
      data: account,
    })
    .catch(() => undefined);
  if (login?.status() !== 200) {
    throw new ExplainedError(
      `Couldn't log in as ${account.email} to find its newest job application.`,
    );
  }
  const { accessToken } = await login.json();
  const list = await request.get(
    new URL('/api/job-applications?size=1', DEV_SERVER_URL).href,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const [newest] = list.ok() ? (await list.json()).content : [];
  if (newest === undefined) {
    throw new ExplainedError(
      `${account.email} has no job applications; run npm run seed:demo first.`,
    );
  }
  return newest.id;
}

// A path with FIRST_JOB_APPLICATION replaced by its id, once it is known.
function resolveFirst(pathWithFirst) {
  return firstJobApplicationId === undefined
    ? pathWithFirst
    : pathWithFirst.replace(
        FIRST_JOB_APPLICATION,
        `/job-applications/${firstJobApplicationId}`,
      );
}

// One capture shows one moment: a popup growing a pixel a frame looks right in
// it (job-applications/05). Spinners and shimmers move without resizing.
async function warnIfStillChanging(page, theme) {
  const resized = await page.evaluate(async (watchMs) => {
    const changed = new Set();
    let isWatching = false;
    const observer = new ResizeObserver((entries) => {
      if (isWatching) {
        entries.forEach(({ target }) => changed.add(target));
      }
    });
    document.querySelectorAll('*').forEach((element) => {
      observer.observe(element);
    });
    // Observing reports every element once, in the next frame.
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
    isWatching = true;
    await new Promise((resolve) => setTimeout(resolve, watchMs));
    observer.disconnect();
    return [...changed].map((element) =>
      [element.tagName.toLowerCase(), ...element.classList].join('.'),
    );
  }, SETTLE_MS);
  if (resized.length > 0) {
    console.warn(
      `Warning: in the ${theme} theme, ${resized.length} elements still changed size a second after the capture, such as ${resized.slice(0, 3).join(', ')}.`,
    );
  }
}

// Cut-off text in an input looks like a shorter value (design/09). Skips
// aria-hidden inputs: a select's own is never seen.
async function warnIfTextCutOff(page, theme) {
  const cutOff = await page.evaluate(() => {
    // Chrome's scrollWidth leaves a placeholder out, so it is measured as a value.
    const isCutOff = (input) => {
      const { value } = input;
      input.value = value || input.placeholder;
      const isTooNarrow = input.scrollWidth > input.clientWidth;
      input.value = value;
      return isTooNarrow;
    };
    return [...document.querySelectorAll('input:not([aria-hidden="true"])')]
      .filter(isCutOff)
      .map((input) => {
        const label = input.labels?.[0]?.textContent ?? input.name;
        return `${label} ("${input.value || input.placeholder}")`;
      });
  });
  if (cutOff.length > 0) {
    console.warn(
      `Warning: in the ${theme} theme, these inputs cut off their text: ${cutOff.join(', ')}.`,
    );
  }
}

// What is too wide first takes the space at the page's side, where no scrollbar
// gives it away, and then makes the page scroll sideways (design/15).
async function warnIfTooWide({ page, theme }) {
  const { scrolledPx, pastColumnPx, widest } = await page.evaluate(() => {
    const ROUNDING_PX = 0.5;
    const root = document.documentElement;
    const main = document.querySelector('main');
    // A modal has its own width, and what a parent cuts off or scrolls stays in it.
    const isInPageFlow = (element) => {
      for (let node = element; node !== main; node = node.parentElement) {
        if (
          node.matches('dialog') ||
          (node !== element && getComputedStyle(node).overflowX !== 'visible')
        ) {
          return false;
        }
      }
      return true;
    };
    const getInnerWidth = (element) => {
      const { paddingLeft, paddingRight } = getComputedStyle(element);
      return (
        element.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
      );
    };
    const getRight = (element) => element.getBoundingClientRect().right;
    const columnWidth = main && getInnerWidth(main);
    const getInnerRight = (element) => {
      const { paddingRight, borderRightWidth } = getComputedStyle(element);
      return (
        getRight(element) -
        parseFloat(paddingRight) -
        parseFloat(borderRightWidth)
      );
    };
    const columnRight = main && getInnerRight(main);
    const pastColumn = [...(main?.querySelectorAll('*') ?? [])].filter(
      (element) =>
        getRight(element) > columnRight + ROUNDING_PX && isInPageFlow(element),
    );
    // An element stretched by a too wide one reaches as far, but fits at its
    // narrowest, so it isn't the cause.
    const isCulprit = (element) => {
      const style = element.getAttribute('style');
      element.style.setProperty('width', 'min-content', 'important');
      const { width } = element.getBoundingClientRect();
      if (style === null) {
        element.removeAttribute('style');
      } else {
        element.setAttribute('style', style);
      }
      return width > columnWidth + ROUNDING_PX;
    };
    const culprits = pastColumn.filter(isCulprit);
    return {
      scrolledPx: root.scrollWidth - root.clientWidth,
      pastColumnPx:
        Math.max(columnRight, ...pastColumn.map(getRight)) - columnRight,
      widest: culprits
        .filter(
          (element) =>
            !culprits.some(
              (other) => other !== element && element.contains(other),
            ),
        )
        .slice(0, 3)
        .map(
          (element) =>
            element.ariaLabel ||
            element.textContent.trim().slice(0, 40) ||
            element.tagName.toLowerCase(),
        ),
    };
  });
  if (scrolledPx > 0) {
    console.warn(
      `Warning: in the ${theme} theme, the page scrolls sideways by ${scrolledPx}px.`,
    );
  }
  if (pastColumnPx > 0) {
    console.warn(
      `Warning: in the ${theme} theme, content reaches ${pastColumnPx.toFixed(1)}px past its column, into the space at the page's side. Too wide: ${widest.map((text) => `"${text}"`).join(', ') || 'cause not found'}.`,
    );
  }
}

async function capturePage({ page, theme }) {
  if (account !== undefined) {
    await logIn(page);
  }
  await openPage(page);
  await runSteps(page, theme);
  checkApiPathsMatched(theme);
  checkSet(theme);
  if (state !== undefined) {
    return captureState(page, theme);
  }
  if (onlyTarget !== undefined) {
    return captureElement({ page, theme });
  }
  // After a --click or --press the viewport is captured: both can scroll to an
  // element, and what it opens (a toast, a popup) is placed in the
  // viewport, not at the top of a full-page capture. A full-page capture
  // would undo a --scroll too.
  return page.screenshot({
    fullPage:
      clicks.length === 0 && values.press.length === 0 && scrolls.length === 0,
  });
}

// A crashed page looks like a good capture until someone opens it, and a later
// --click would only say its element is missing (job-applications/13).
async function checkNotCrashed({ page, theme }) {
  const heading = page.getByRole('heading', { name: CRASH_TITLE, exact: true });
  if (values['allow-crash'] || (await heading.count()) === 0) {
    return;
  }
  // The error screen ends with the error's message on the dev server.
  const message = await page.locator('main p').last().textContent();
  // Not always <path>: a login or a --click may have led elsewhere.
  const { pathname } = new URL(page.url());
  throw new ExplainedError(
    `${pathname} shows "${CRASH_TITLE}" in the ${theme} theme: "${message}". If the code looks right, the dev server may hold an old version of a file: save it again. --allow-crash captures this screen on purpose.`,
  );
}

// Cut out of the whole page scrolled to its top: anywhere else, the sticky
// header is drawn over what is captured.
async function captureElement({ page, theme }) {
  const element = await findElement(page, onlyTarget, theme);
  // Into view first, for an element in something that scrolls by itself, such
  // as a modal's fields.
  await element.evaluate((node) => node.scrollIntoView());
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  return page.screenshot({
    fullPage: true,
    clip: await element.boundingBox(),
  });
}

async function captureState(page, theme) {
  const element = await findElement(page, state, theme);
  // A page nobody has clicked treats script focus as keyboard focus, so
  // :focus-visible styles and focus-only popups show.
  const reach = () =>
    state.action === 'hover' ? element.hover() : element.focus();
  if (scrolls.length > 0) {
    await reachWithoutScrolling({ page, theme, reach });
  } else {
    await element.evaluate((node) => {
      node.scrollIntoView({ block: 'center', inline: 'center' });
    });
    await reach();
  }
  await page.waitForTimeout(SETTLE_MS);
  // Only animations that end are awaited: spinners and shimmers loop forever,
  // and one that follows a scroll position may never end.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          animation.timeline !== document.timeline ||
          animation.effect?.getComputedTiming().iterations === Infinity,
      ),
  );

  const box = await element.boundingBox();
  const viewport = page.viewportSize();
  const x = Math.max(0, box.x - MARGIN_PX);
  const y = Math.max(0, box.y - MARGIN_PX);
  return page.screenshot({
    clip: {
      x,
      y,
      width: Math.min(viewport.width, box.x + box.width + MARGIN_PX) - x,
      height: Math.min(viewport.height, box.y + box.height + MARGIN_PX) - y,
    },
  });
}

// The captures left to right in one image, at their own size, drawn by a page.
async function joinCaptures(captures) {
  const page = await browser.newPage();
  const images = captures
    .map(
      (capture) =>
        `<img src="data:image/png;base64,${capture.toString('base64')}">`,
    )
    .join('');
  await page.setContent(
    `<body style="margin: 0"><div style="display: inline-flex; align-items: flex-start; gap: 16px; background: gray">${images}</div></body>`,
  );
  const joined = await page.locator('div').screenshot();
  await page.close();
  return joined;
}

async function save(fileName, image) {
  const file = resolve(OUTPUT_DIR, fileName);
  await writeFile(file, image);
  console.log(file);
}

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR);

const pageStem = [
  slug(givenPath) || 'index',
  ...clicks.map((click) => `click-${slug(`${click.role} ${click.name}`)}`),
  ...values.press.map((key) => `press-${slug(key)}`),
  ...scrolls.map(({ distance }) => `scroll-${distance}`),
  ...(onlyTarget === undefined
    ? []
    : [`only-${slug(`${onlyTarget.role} ${onlyTarget.name}`)}`]),
  ...(values['mid-transition'] ? ['mid-transition'] : []),
  ...(values.scrollbars ? ['scrollbars'] : []),
].join('-');
const fileStem =
  state === undefined
    ? pageStem
    : `${pageStem}-${state.action}-${slug(`${state.role} ${state.name}`)}`;
// The installed Chrome, the browser the tests run in (vitest.config.ts).
const browser = await chromium.launch({
  channel: 'chrome',
  // Playwright hides them in a headless browser.
  ignoreDefaultArgs: values.scrollbars ? ['--hide-scrollbars'] : [],
});
// Found before any page opens, when an option names FIRST_JOB_APPLICATION.
let firstJobApplicationId;
// The <api-path>s no request of the page on screen has matched yet.
const unmatchedApiPaths = new Set();
// The --set fields no record the API answered has had yet.
const unsetFields = new Set();
// The requests --set kept from the API.
const refusedRequests = new Set();
// <path> with FIRST_JOB_APPLICATION resolved; the error messages name it.
let path = givenPath;
try {
  if (values.login || usesFirstJobApplication()) {
    const setup = await browser.newContext();
    if (values.login) {
      await ensureDevAccount(setup.request);
    }
    if (usesFirstJobApplication()) {
      firstJobApplicationId = await findFirstJobApplicationId(setup.request);
      path = resolveFirst(givenPath);
    }
    await setup.close();
  }
  const captures = [];
  for (const theme of THEMES) {
    // A fresh context stores no theme, so the page starts in the OS colour
    // scheme it is given.
    const context = await browser.newContext({
      colorScheme: theme,
      reducedMotion: values['reduced-motion'] ? 'reduce' : 'no-preference',
      deviceScaleFactor: state === undefined ? 1 : CLOSE_UP_SCALE,
      viewport,
      hasTouch: values.touch,
    });
    const page = await context.newPage();
    if (textSize !== undefined) {
      // The browser's own setting, which breakpoints in rem follow too.
      const session = await context.newCDPSession(page);
      await session.send('Page.setFontSizes', {
        fontSizes: { standard: textSize },
      });
    }
    // Checked after a failure too: a crash is the reason for whatever failed.
    const capture = await capturePage({ page, theme }).finally(() =>
      checkNotCrashed({ page, theme }),
    );
    if (values['side-by-side']) {
      captures.push(capture);
    } else {
      await save(`${fileStem}-${theme}.png`, capture);
    }
    await warnIfTextCutOff(page, theme);
    await warnIfTooWide({ page, theme });
    await warnIfStillChanging(page, theme);
    await context.close();
  }
  // Hovering and showing scrollbars are about a mouse.
  const isForMouse = state?.action === 'hover' || values.scrollbars;
  if (viewport.width < PHONE_BREAKPOINT_PX && !values.touch && !isForMouse) {
    console.warn(
      'Note: this narrow window has a mouse. Capture it with --touch too: buttons and fields are larger on a phone, so more can wrap.',
    );
  }
  if (values['side-by-side']) {
    await save(`${fileStem}-side-by-side.png`, await joinCaptures(captures));
  }
} catch (error) {
  if (error instanceof ExplainedError) {
    console.error(error.message);
    process.exit(1);
  }
  console.error(
    `Could not capture ${path}; is the dev server running at ${DEV_SERVER_URL}?`,
  );
  throw error;
} finally {
  await browser.close();
}
