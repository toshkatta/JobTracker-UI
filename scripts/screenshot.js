// Captures a page of the running dev server in the light and the dark theme,
// for checking a changed screen in both: `npm run screenshot -- /style-guide`.
// `--hover <role>:<name>` or `--focus <role>:<name>` captures the area around
// one element in that state instead, to check a tooltip, a popup, a hover
// style or a focus ring: `npm run screenshot -- /style-guide --hover
// button:Delete`. The images go to .screenshots/, which is emptied first;
// delete it once the check is done.
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';

const DEV_SERVER_URL = 'http://localhost:5173';
const OUTPUT_DIR = resolve('.screenshots');
const THEMES = ['light', 'dark'];
const USAGE =
  'Usage: npm run screenshot -- <path> [--hover <role>:<name> | --focus <role>:<name>]';

// Longer than any open delay (a tooltip's is 100 ms), so whatever the state
// opens has started before the capture waits for its animations to end.
const SETTLE_MS = 1000;
// Room around the element for a tooltip or a popup beside it.
const MARGIN_PX = 160;
// Twice the pixels, so small text in a close-up is readable.
const CLOSE_UP_SCALE = 2;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { hover: { type: 'string' }, focus: { type: 'string' } },
});
const [path] = positionals;
const state = readState(values);
if (path === undefined || !path.startsWith('/') || state === null) {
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
  const separator = target.indexOf(':');
  if (separator < 1) {
    return null;
  }
  return {
    action,
    role: target.slice(0, separator),
    name: target.slice(separator + 1),
  };
}

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// An element to put in a state isn't on the page, such as a toggle named for
// the other theme.
class MissingElementError extends Error {}

async function captureState(page, file, theme) {
  const element = page
    .getByRole(state.role, { name: state.name, exact: true })
    .first();
  if ((await element.count()) === 0) {
    throw new MissingElementError(
      `No ${state.role} named "${state.name}" on ${path} in the ${theme} theme.`,
    );
  }
  await element.evaluate((node) => {
    node.scrollIntoView({ block: 'center', inline: 'center' });
  });
  if (state.action === 'hover') {
    await element.hover();
  } else {
    // A page nobody has clicked treats script focus as keyboard focus, so
    // :focus-visible styles and focus-only popups show.
    await element.focus();
  }
  await page.waitForTimeout(SETTLE_MS);
  // Spinners and shimmers loop forever; only animations that end are awaited.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          animation.effect?.getComputedTiming().iterations === Infinity,
      ),
  );

  const box = await element.boundingBox();
  const viewport = page.viewportSize();
  const x = Math.max(0, box.x - MARGIN_PX);
  const y = Math.max(0, box.y - MARGIN_PX);
  await page.screenshot({
    path: file,
    clip: {
      x,
      y,
      width: Math.min(viewport.width, box.x + box.width + MARGIN_PX) - x,
      height: Math.min(viewport.height, box.y + box.height + MARGIN_PX) - y,
    },
  });
}

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR);

const pageStem = slug(path) || 'index';
const fileStem =
  state === undefined
    ? pageStem
    : `${pageStem}-${state.action}-${slug(`${state.role} ${state.name}`)}`;
const browser = await chromium.launch();
try {
  for (const theme of THEMES) {
    // A fresh context stores no theme, so the page starts in the OS colour
    // scheme it is given.
    const context = await browser.newContext({
      colorScheme: theme,
      deviceScaleFactor: state === undefined ? 1 : CLOSE_UP_SCALE,
    });
    const page = await context.newPage();
    await page.goto(new URL(path, DEV_SERVER_URL).href, {
      waitUntil: 'networkidle',
    });
    const file = resolve(OUTPUT_DIR, `${fileStem}-${theme}.png`);
    if (state === undefined) {
      await page.screenshot({ path: file, fullPage: true });
    } else {
      await captureState(page, file, theme);
    }
    console.log(file);
    await context.close();
  }
} catch (error) {
  if (error instanceof MissingElementError) {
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
