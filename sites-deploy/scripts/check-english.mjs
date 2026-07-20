import { readFileSync } from 'node:fs';

const files = [
  'index.html',
  'js/main.js',
  'js/dh.js',
  'public/index.html',
  'public/js/main.js',
  'public/js/dh.js',
];

const han = /\p{Script=Han}/u;
const failures = files.filter((file) => han.test(readFileSync(file, 'utf8')));

if (failures.length) {
  console.error(`Chinese text remains in: ${failures.join(', ')}`);
  process.exit(1);
}

console.log('English content check passed.');
