import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const hosts = ['https://www.youtube.com/*', 'https://www.1001tracklists.com/*'];
const matches = ['*://www.youtube.com/watch*', '*://www.1001tracklists.com/tracklist/*'];
for (const [browser, version] of [
  ['chrome-mv3', 3],
  ['firefox-mv2', 2],
]) {
  const root = resolve('.output', browser);
  const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
  const check = (field, expected) =>
    assert.deepEqual(
      [...(manifest[field] ?? [])].sort(),
      [...expected].sort(),
      browser + ': review ' + field,
    );
  assert.equal(manifest.manifest_version, version, browser);
  check('permissions', version === 3 ? ['storage'] : ['storage', ...hosts]);
  check('host_permissions', version === 3 ? hosts : []);
  check('optional_permissions', []);
  check('optional_host_permissions', []);
  assert.deepEqual(
    manifest.content_scripts.flatMap((s) => s.matches).sort(),
    [...matches].sort(),
    browser + ': review content matches',
  );
  const files = [
    ...(version === 3 ? [manifest.background.service_worker] : manifest.background.scripts),
    manifest.options_ui.page,
    ...Object.values(manifest.icons),
    ...Object.values((version === 3 ? manifest.action : manifest.browser_action).default_icon),
    ...manifest.content_scripts.flatMap((s) => [...s.js, ...(s.css ?? [])]),
  ];
  for (const file of files) {
    const path = resolve(root, file);
    assert.ok(
      path.startsWith(root + sep) && statSync(path, { throwIfNoEntry: false })?.isFile(),
      browser + ': missing or unsafe manifest resource ' + file + '. Rebuild with pnpm check.',
    );
  }
  console.log(browser + ' permissions and files verified');
}
