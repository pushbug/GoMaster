#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const planPath = path.resolve('docs/current_plan.md');
if (!fs.existsSync(planPath)) {
  console.error('[plan-check] FAIL: docs/current_plan.md not found.');
  process.exit(1);
}

const content = fs.readFileSync(planPath, 'utf8');
const lines = content.split(/\r?\n/);

const statusLine = lines.find((l) => /^Status:\s*(ACTIVE|COMPLETE)\s*$/.test(l));
if (!statusLine) {
  console.error('[plan-check] FAIL: Missing valid "Status: ACTIVE" or "Status: COMPLETE" line.');
  process.exit(1);
}

const stepLines = lines.filter((l) => /^- \[[ x]\] Step /.test(l));
if (stepLines.length === 0 || stepLines.length > 7) {
  console.error(`[plan-check] FAIL: Expected 1..7 steps, found ${stepLines.length}.`);
  process.exit(1);
}

const stepRegex = /^- \[[ x]\] Step ([1-7]): .+ -> Verify: .+$/;
for (let i = 0; i < stepLines.length; i++) {
  const match = stepLines[i].match(stepRegex);
  if (!match) {
    console.error(`[plan-check] FAIL: Invalid step syntax at line: ${stepLines[i]}`);
    process.exit(1);
  }
  const expectedNum = i + 1;
  if (Number(match[1]) !== expectedNum) {
    console.error(`[plan-check] FAIL: Expected Step ${expectedNum}, found Step ${match[1]}.`);
    process.exit(1);
  }
}

const docsLine = lines.find((l) => l.startsWith('Docs to read during .dev:'));
if (docsLine) {
  const docRefs = [...docsLine.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  for (const ref of docRefs) {
    if (!fs.existsSync(path.resolve(ref))) {
      console.error(`[plan-check] FAIL: Referenced doc missing: ${ref}`);
      process.exit(1);
    }
  }
}

console.log(`[plan-check] OK (${statusLine.trim()}, ${stepLines.length} steps valid).`);
