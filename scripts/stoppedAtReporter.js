// A Vitest reporter for testOnCommit.js: where each failed test stopped. One
// that stopped in its setup proves nothing about the assertions after it.
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

// A timeout that names no step points at the line the test or hook starts on,
// not where it stopped.
const TIMED_OUT_ANYWHERE = /^(Test|Hook) timed out(?!.*while waiting for)/;

export default function createStoppedAtReporter() {
  return { onTestRunEnd: printWhereTestsStopped };
}

function printWhereTestsStopped(testModules) {
  const failures = testModules.flatMap((testModule) =>
    [...testModule.children.allTests('failed')].map((test) =>
      describeFailure({ test, file: testModule.moduleId }),
    ),
  );
  printFailures({
    heading:
      'Where each failed test stopped. It is red only if that line is the assertion for the behaviour taken out:',
    failures: failures.filter(({ place }) => place !== undefined),
  });
  printFailures({
    heading:
      'Stopped at an unknown line, so not shown to be red. After a timeout, raise --testTimeout until the step that waits fails by itself:',
    failures: failures.filter(({ place }) => place === undefined),
  });
}

function describeFailure({ test, file }) {
  const [error] = test.result().errors;
  const [message] = stripVTControlCharacters(
    String(error?.message ?? 'No error message'),
  ).split('\n');
  // A helper in the test file has a frame too; the test's own comes after it.
  const line = TIMED_OUT_ANYWHERE.test(message)
    ? undefined
    : error?.stacks?.findLast((frame) => frame.file === file)?.line;
  return {
    name: test.fullName,
    message,
    place: line && describePlace({ file, line }),
  };
}

function describePlace({ file, line }) {
  const code = readFileSync(file, 'utf8').split('\n')[line - 1].trim();
  return `${relative(process.cwd(), file)}:${line}  ${code}`;
}

function printFailures({ heading, failures }) {
  if (failures.length === 0) {
    return;
  }
  console.log(`\n${heading}`);
  failures.forEach(({ name, place, message }) => {
    console.log(
      ['', name, place && `  ${place}`, `  ${message}`]
        .filter((text) => text !== undefined)
        .join('\n  '),
    );
  });
}
