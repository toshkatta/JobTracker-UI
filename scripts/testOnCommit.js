// Runs test files from the working copy against the source of another commit,
// such as main, to see them fail without the change. The working copy, and the
// dev server that serves it, stay as they are.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

const USAGE = `Usage: npm run test:on -- <commit> <file>... [--patch <diff>] [<vitest option>...]

Run from the repo's root, where the paths start. Checks <commit> out into a
temporary folder, copies each <file> there from the working copy, runs those
that are tests, and lists where each failed one stopped. Name a helper the tests
need and the commit doesn't have, such as src/test/toasts.ts, beside them.
--patch <diff> applies a diff to <commit>'s source first, to try a change. The
named files are copied after it, so the diff can't change those. To make the
diff, edit a copy of the source file outside the repo, then run this, keeping the
quotes (a path can contain $):
  diff -u --label 'a/<path>' --label 'b/<path>' '<path>' <copy> > <diff>
Apart from --patch, everything from the first argument that starts with a dash
goes to Vitest:
-t "<name>", --testTimeout=7000, --silent=false.

Example: npm run test:on -- main src/routes/_session/login.test.tsx --testTimeout=7000`;
const TEST_FILE = /\.test\.[jt]sx?$/;
const VITEST_PATH = resolve('node_modules/vitest/vitest.mjs');
const REPORTER_PATH = resolve('scripts/stoppedAtReporter.js');
const LOCK_FILE = 'package-lock.json';

const { patchPath, otherArguments } = takePatchPath(process.argv.slice(2));
const [commit, ...rest] = otherArguments;
const firstOption = rest.findIndex((argument) => argument.startsWith('-'));
const files = (firstOption === -1 ? rest : rest.slice(0, firstOption)).map(
  (file) => relative(process.cwd(), resolve(file)),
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
  files.forEach(copyIntoFolder);
  console.log(
    `Running on ${git(['log', '-1', '--format=%h %s', commit])}${patchPath === undefined ? '' : `, with ${patchPath}`}`,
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
  const missingFile = files.find((file) => !existsSync(file));
  return missingFile && `${missingFile} doesn't exist in the working copy.`;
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

function copyIntoFolder(file) {
  const target = join(folder, file);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(file, target);
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}
