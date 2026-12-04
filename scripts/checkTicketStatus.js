// Fails a ticket's pull request until the ticket says `Status: done`, and
// until its spec does too once every ticket in the feature is done
// (docs/agents/issue-tracker.md, "Done, blockers and reopening"). A ticket's
// branch is `<feature>/<NN>-<slug>`; any other branch passes. CI passes the
// pull request's branch as an argument; locally it is the current branch.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const TICKET_BRANCH = /^(?<feature>[a-z0-9-]+)\/(?<number>\d{2})-/;
const STATUS_LINE = /^(?:\*\*Status:\*\*|Status:)\s*(?<status>\S+)/m;
// Wayfinding tickets carry a `Type:` line and resolve rather than finish.
const TYPE_LINE = /^(?:\*\*Type:\*\*|Type:)/m;

const branch =
  process.argv[2] ||
  execFileSync('git', ['branch', '--show-current'], {
    encoding: 'utf8',
  }).trim();

const match = TICKET_BRANCH.exec(branch);
const issuesDir = match && join('.scratch', match.groups.feature, 'issues');
if (match === null || !existsSync(issuesDir)) {
  console.log(`${branch} is not a ticket branch; nothing to check.`);
  process.exit(0);
}

const tickets = readdirSync(issuesDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const path = join(issuesDir, file);
    const text = readFileSync(path, 'utf8');
    return {
      path,
      number: file.slice(0, 2),
      status: STATUS_LINE.exec(text)?.groups.status,
      isWayfinding: TYPE_LINE.test(text),
    };
  })
  .filter((ticket) => !ticket.isWayfinding);

const ticket = tickets.find(
  (candidate) => candidate.number === match.groups.number,
);
if (ticket === undefined) {
  console.log(`${branch} names no ticket in ${issuesDir}; nothing to check.`);
  process.exit(0);
}

const problems = [];
if (ticket.status !== 'done') {
  problems.push(
    `${ticket.path} says Status: ${ticket.status ?? '(none)'}. Set it to done in this branch, so the merge finishes the ticket.`,
  );
}

const specPath = join('.scratch', match.groups.feature, 'spec.md');
const isFeatureDone = tickets.every(
  (candidate) => candidate === ticket || candidate.status === 'done',
);
if (isFeatureDone && existsSync(specPath)) {
  const specStatus = STATUS_LINE.exec(readFileSync(specPath, 'utf8'))?.groups
    .status;
  if (specStatus !== 'done') {
    problems.push(
      `This is the feature's last open ticket, but ${specPath} says Status: ${specStatus ?? '(none)'}. Set it to done too.`,
    );
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(
    'See docs/agents/issue-tracker.md, "Done, blockers and reopening".',
  );
  process.exit(1);
}
console.log(`${ticket.path} is done.`);
