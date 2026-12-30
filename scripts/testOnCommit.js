// Runs test files from the working copy against the source of another commit,
// such as main, to see them fail without the change. The working copy, and the
// dev server that serves it, stay as they are.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

const USAGE = `Usage: npm run test:on -- <commit> <file>... [--replace <path> <old> <new>]... [--patch <diff>] [<vitest option>...]

Run from the repo's root, where the paths start. Checks <commit> out into a
temporary folder, copies each <file> there from the working copy, runs those
that are tests, and lists where each failed one stopped. Name a helper the tests
need and the commit doesn't have, such as src/test/toasts.ts, beside them.
--replace <path> <old> <new> tries a change to <commit>'s source: <path> is in
src/, <old> is there exactly once, and '' as <new> takes it out. Repeatable.
--patch <diff> applies a diff, before any --replace, for a change too big to
quote. To make the diff, edit a copy of the source file outside the repo, then
run this, keeping the quotes (a path can contain $):
  diff -u --label 'a/<path>' --label 'b/<path>' '<path>' <copy> > <diff>
Neither can change the named files, which are copied afterwards.
Apart from these two, everything from the first argument that starts with a dash
goes to Vitest:
-t "<name>", --testTimeout=7000, --silent=false.

Example: npm run test:on -- main src/routes/_session/login.test.tsx --testTimeout=7000`;
const SOURCE_PATH = /^src\//;
// Such as --testTimeout=7000 or -t.
const COMMAND_LINE_OPTION = /^-(-|[a-z]$)/i;
const TEST_FILE = /\.test\.[jt]sx?$/;
const VITEST_PATH = resolve('node_modules/vitest/vitest.mjs');
const REPORTER_PATH = resolve('scripts/stoppedAtReporter.js');
const LOCK_FILE = 'package-lock.json';

const { replacements, argumentsLeft } = takeReplacements(process.argv.slice(2));
const { patchPath, otherArguments } = takePatchPath(argumentsLeft);
const [commit, ...rest] = otherArguments;
const firstOption = rest.findIndex((argument) => argument.startsWith('-'));
const files = (firstOption === -1 ? rest : rest.slice(0, firstOption)).map(
  toRepoPath,
);
const vitestOptions = firstOption === -1 ? [] : rest.slice(firstOption);
const testFiles = files.filter((file) => TEST_FILE.test(file));

const mistake = findMistake();
if (mistake !== undefined) {
  console.error(`${mistake}\n\n${USAGE}`);
  process.exit(1);
}

const folder = join(mkdtempSync(join(tmpdir(), 'test-on-commit-')), 'repo');
// Ctrl+C reaches Vitest too; without a listener here, it would skip the cleanup.
process.on('SIGINT', () => {});
try {
  git(['worktree', 'add', '--quiet', '--detach', folder, commit]);
  if (git(['diff', '--name-only', commit, '--', LOCK_FILE]) !== '') {
    console.warn(
      `${LOCK_FILE} differs on ${commit}: this runs with the packages installed now.`,
    );
  }
  symlinkSync(resolve('node_modules'), join(folder, 'node_modules'));
  if (patchPath !== undefined) {
    git(['-C', folder, 'apply', resolve(patchPath)]);
  }
  replacements.forEach(replaceInFolder);
  files.forEach(copyIntoFolder);
  console.log(
    `Running on ${git(['log', '-1', '--format=%h %s', commit])}${patchPath === undefined ? '' : `, with ${patchPath}`}${replacements.map(({ path }) => `, with a change to ${path}`).join('')}`,
  );
  process.exitCode = await runTests();
} finally {
  removeFolder();
}

// Vitest runs directly, not through npx, so a signal can be passed on to it
// and its exit means nothing uses the folder any more.
function runTests() {
  const vitest = spawn(
    process.execPath,
    [
      VITEST_PATH,
      'run',
      ...testFiles,
      '--reporter=default',
      `--reporter=${REPORTER_PATH}`,
      ...vitestOptions,
    ],
    { cwd: folder, stdio: 'inherit' },
  );
  process.on('SIGTERM', () => vitest.kill());
  return new Promise((done) => {
    vitest.on('exit', (status) => done(status ?? 1));
  });
}

function removeFolder() {
  if (existsSync(folder)) {
    // Takes the node_modules link with it, not the packages it points to.
    git(['worktree', 'remove', '--force', folder]);
  }
  rmSync(dirname(folder), { recursive: true, force: true });
}

function takeReplacements(args) {
  const index = args.indexOf('--replace');
  if (index === -1) {
    return { replacements: [], argumentsLeft: args };
  }
  const [path, oldText, newText] = args.slice(index + 1, index + 4);
  const { replacements, argumentsLeft } = takeReplacements(
    args.toSpliced(index, 4),
  );
  return {
    replacements: [
      { path: path && toRepoPath(path), oldText, newText },
      ...replacements,
    ],
    argumentsLeft,
  };
}

function takePatchPath(args) {
  const index = args.indexOf('--patch');
  return index === -1
    ? { otherArguments: args }
    : {
        // Empty when nothing follows it, which findMistake reports.
        patchPath: args[index + 1] ?? '',
        otherArguments: args.toSpliced(index, 2),
      };
}

function findMistake() {
  if (commit === undefined || commit.startsWith('-')) {
    return 'Name a commit.';
  }
  if (!isCommit(commit)) {
    return `${commit} isn't a commit.`;
  }
  if (testFiles.length === 0) {
    return 'Name at least one test file.';
  }
  if (patchPath !== undefined && !existsSync(patchPath)) {
    return `--patch needs a file that exists, not "${patchPath}".`;
  }
  if (replacements.some(({ newText }) => newText === undefined)) {
    return '--replace needs a path, the old text and the new text.';
  }
  const outsideSource = replacements.find(
    ({ path }) => !SOURCE_PATH.test(path),
  );
  if (outsideSource !== undefined) {
    return `--replace changes files in src/ only, not ${outsideSource.path}.`;
  }
  if (replacements.some(({ oldText }) => oldText === '')) {
    return "--replace needs an old text that isn't empty.";
  }
  // Most likely the next option, after a forgotten ''.
  const optionAsText = replacements.find(({ newText }) =>
    COMMAND_LINE_OPTION.test(newText),
  );
  if (optionAsText !== undefined) {
    return `--replace takes '' to remove the old text, not "${optionAsText.newText}". A new text that looks like an option needs --patch.`;
  }
  const replacedTestFile = replacements.find(({ path }) =>
    files.includes(path),
  );
  if (replacedTestFile !== undefined) {
    return `--replace can't change ${replacedTestFile.path}, which is copied from the working copy.`;
  }
  const missingFile = files.find((file) => !existsSync(file));
  return missingFile && `${missingFile} doesn't exist in the working copy.`;
}

function toRepoPath(path) {
  return relative(process.cwd(), resolve(path));
}

function isCommit(name) {
  const { status } = spawnSync('git', [
    'rev-parse',
    '--verify',
    '--quiet',
    `${name}^{commit}`,
  ]);
  return status === 0;
}

function replaceInFolder({ path, oldText, newText }) {
  const target = join(folder, path);
  if (!existsSync(target)) {
    throw new Error(`--replace: ${commit} has no ${path}.`);
  }
  const parts = readFileSync(target, 'utf8').split(oldText);
  if (parts.length !== 2) {
    throw new Error(
      `--replace: the old text must be in ${path} once, not ${parts.length - 1} times.`,
    );
  }
  writeFileSync(target, parts.join(newText));
}

function copyIntoFolder(file) {
  const target = join(folder, file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(file, target);
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}
