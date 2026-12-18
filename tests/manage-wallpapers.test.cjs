// tests/manage-wallpapers.test.cjs
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execSync } = require('child_process');

console.log('Running installer unit tests...');

const rootDir = path.resolve(__dirname, '..');

// Test 1: Verify uninstall alias exists in help / error handling
try {
  execSync('node manage-wallpapers.cjs invalid-action', { cwd: rootDir, stdio: 'pipe' });
  assert.fail('Should have failed for invalid action');
} catch (e) {
  const err = (e.stderr || e.stdout || '').toString();
  assert(err.includes('uninstall'), 'Error message must list uninstall as valid action');
  assert(err.includes('Use install, verify, status, restore, or uninstall'), 'Error message must list all valid actions');
}

// Test 2: Verify uninstall CLI action is normalized to restore (does not throw invalid action error)
try {
  execSync('node manage-wallpapers.cjs uninstall /nonexistent/path/app.asar', {
    cwd: rootDir,
    stdio: 'pipe'
  });
  assert.fail('Should fail on nonexistent archive');
} catch (e) {
  const err = (e.stderr || e.stdout || '').toString();
  assert(!err.includes('Use install, verify, status'), 'uninstall action must be recognized as valid');
  assert(err.includes('Antigravity was not found at') || err.includes('No wallpaper backup found'), 'uninstall must proceed to action handling');
}

// Test 3: Linux candidate path resolution
const installer = require('../manage-wallpapers.cjs');
assert(typeof installer.resolveArchive === 'function', 'resolveArchive must be exported');

const originalPlatform = process.platform;
const originalArgv = [...process.argv];
const originalEnvAsar = process.env.ANTIGRAVITY_ASAR;
const originalEnvAppPath = process.env.ANTIGRAVITY_APP_PATH;
const originalExists = fs.existsSync;

try {
  Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });
  delete process.env.ANTIGRAVITY_ASAR;
  delete process.env.ANTIGRAVITY_APP_PATH;
  process.argv = ['node', 'manage-wallpapers.cjs', 'status'];

  const expectedLinuxPaths = [
    '/opt/Antigravity/resources/app.asar',
    '/opt/antigravity/resources/app.asar',
    '/usr/lib/antigravity/resources/app.asar',
    '/usr/lib/Antigravity/resources/app.asar',
    path.join(os.homedir(), '.local', 'share', 'antigravity', 'resources', 'app.asar'),
    path.join(os.homedir(), '.local', 'share', 'Antigravity', 'resources', 'app.asar')
  ];

  for (const expected of expectedLinuxPaths) {
    fs.existsSync = (p) => p === expected;
    const resolved = installer.resolveArchive();
    assert.strictEqual(resolved, expected, 'resolveArchive should discover Linux path: ' + expected);
  }

  // When none exist, should fall back to first Linux candidate
  fs.existsSync = () => false;
  assert.strictEqual(installer.resolveArchive(), '/opt/Antigravity/resources/app.asar', 'Default candidate on Linux should be /opt/Antigravity/resources/app.asar');
} finally {
  Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  process.argv = [...originalArgv];
  if (originalEnvAsar !== undefined) process.env.ANTIGRAVITY_ASAR = originalEnvAsar;
  if (originalEnvAppPath !== undefined) process.env.ANTIGRAVITY_APP_PATH = originalEnvAppPath;
  fs.existsSync = originalExists;
}

// Test 4: Check replace() permission error formatting logic
assert(typeof installer.replace === 'function', 'replace must be exported');

const originalWrite = fs.writeFileSync;
const originalUnlink = fs.unlinkSync;

try {
  // Test win32 EACCES / EPERM -> PowerShell as Administrator
  Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
  fs.writeFileSync = () => { const err = new Error('access denied'); err.code = 'EACCES'; throw err; };
  fs.unlinkSync = () => {};
  assert.throws(() => installer.replace(Buffer.from('')), /Run PowerShell as Administrator/);

  fs.writeFileSync = () => { const err = new Error('operation not permitted'); err.code = 'EPERM'; throw err; };
  assert.throws(() => installer.replace(Buffer.from('')), /Run PowerShell as Administrator/);

  // Test linux EACCES / EPERM -> sudo node manage-wallpapers.cjs
  Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });
  process.argv[2] = 'install';
  fs.writeFileSync = () => { const err = new Error('access denied'); err.code = 'EACCES'; throw err; };
  assert.throws(() => installer.replace(Buffer.from('')), /Run with: sudo node manage-wallpapers\.cjs install/);

  fs.writeFileSync = () => { const err = new Error('operation not permitted'); err.code = 'EPERM'; throw err; };
  assert.throws(() => installer.replace(Buffer.from('')), /Run with: sudo node manage-wallpapers\.cjs install/);

  // Test EBUSY across platforms -> in use message
  fs.writeFileSync = () => { const err = new Error('resource busy'); err.code = 'EBUSY'; throw err; };
  assert.throws(() => installer.replace(Buffer.from('')), /The app archive is in use\. Close Antigravity completely/);

  // Test backup and old backup permission error formatting
  assert(typeof installer.permissionError === 'function', 'permissionError must be exported');
  const backupPath = '/opt/Antigravity/resources/app.asar.ascii-wallpapers.backup';
  const oldBackupPath = '/opt/Antigravity/resources/app.asar.ascii-wallpapers.backup.previous-12345';

  Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });
  process.argv[2] = 'install';
  const linuxBackupErr = installer.permissionError(backupPath);
  assert.strictEqual(
    linuxBackupErr.message,
    'Permission denied writing to ' + backupPath + '. Run with: sudo node manage-wallpapers.cjs install'
  );
  const linuxOldErr = installer.permissionError(oldBackupPath);
  assert.strictEqual(
    linuxOldErr.message,
    'Permission denied writing to ' + oldBackupPath + '. Run with: sudo node manage-wallpapers.cjs install'
  );

  Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
  const winBackupErr = installer.permissionError(backupPath);
  assert.strictEqual(
    winBackupErr.message,
    'Permission denied writing to ' + backupPath + '. Run PowerShell as Administrator and try again.'
  );
} finally {
  Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  process.argv = [...originalArgv];
  fs.writeFileSync = originalWrite;
  fs.unlinkSync = originalUnlink;
}

// Test 5: Linux ELF integrity fuse inspection and inspect() reporting
assert(typeof installer.asarIntegrityFuse === 'function', 'asarIntegrityFuse must be exported');
assert(typeof installer.inspect === 'function', 'inspect must be exported');

function makeFuseBuffer(wireString) {
  const sentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
  const version = Buffer.from([1]);
  const wire = Buffer.from(wireString, 'latin1');
  const len = Buffer.from([wire.length]);
  return Buffer.concat([Buffer.from('ELF_HEADER_DUMMY_DATA'), sentinel, version, len, wire]);
}

function makeMinimalAsar() {
  const json = Buffer.from(JSON.stringify({ files: {} }));
  const padded = Math.ceil((4 + json.length) / 4) * 4;
  const head = Buffer.alloc(8 + padded);
  head.writeUInt32LE(4 + padded, 0);
  head.writeUInt32LE(json.length, 4);
  json.copy(head, 8);
  const size = Buffer.alloc(8);
  size.writeUInt32LE(4, 0);
  size.writeUInt32LE(head.length, 4);
  return Buffer.concat([size, head]);
}

const originalReadFileSync = fs.readFileSync;

try {
  Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });

  // 1. Binary lookup precedence: checks 'antigravity' first, then 'Antigravity'
  let checkedPaths = [];
  let readPath = null;
  fs.existsSync = (p) => {
    checkedPaths.push(p);
    return path.basename(p) === 'antigravity';
  };
  fs.readFileSync = (p) => {
    readPath = p;
    return makeFuseBuffer('00001');
  };

  let status = installer.asarIntegrityFuse();
  assert.strictEqual(status, 'on', 'Should return "on" when fuse 4 is "1"');
  assert.strictEqual(path.basename(readPath), 'antigravity', 'Should prefer lowercase antigravity binary');

  // If lowercase does not exist, checks Antigravity (capitalized)
  checkedPaths = [];
  readPath = null;
  fs.existsSync = (p) => {
    checkedPaths.push(p);
    return path.basename(p) === 'Antigravity';
  };
  fs.readFileSync = (p) => {
    readPath = p;
    return makeFuseBuffer('00000');
  };

  status = installer.asarIntegrityFuse();
  assert.strictEqual(status, 'off', 'Should return "off" when fuse 4 is "0"');
  assert.strictEqual(path.basename(readPath), 'Antigravity', 'Should fallback to uppercase Antigravity binary');

  // If neither exists, returns 'unknown'
  fs.existsSync = () => false;
  status = installer.asarIntegrityFuse();
  assert.strictEqual(status, 'unknown', 'Should return "unknown" when binary does not exist');

  // 2. Wire parsing edge cases
  fs.existsSync = () => true;

  // Wire too short
  fs.readFileSync = () => makeFuseBuffer('000');
  assert.strictEqual(installer.asarIntegrityFuse(), 'unknown', 'Should return "unknown" when fuse wire is too short');

  // Sentinel missing
  fs.readFileSync = () => Buffer.from('binary data without sentinel');
  assert.strictEqual(installer.asarIntegrityFuse(), 'unknown', 'Should return "unknown" when sentinel is missing');

  // Unreadable binary (EACCES / EPERM / EIO)
  fs.readFileSync = () => { const err = new Error('permission denied'); err.code = 'EACCES'; throw err; };
  assert.strictEqual(installer.asarIntegrityFuse(), 'unknown', 'Should return "unknown" when binary read throws EACCES');

  fs.readFileSync = () => { const err = new Error('operation not permitted'); err.code = 'EPERM'; throw err; };
  assert.strictEqual(installer.asarIntegrityFuse(), 'unknown', 'Should return "unknown" when binary read throws EPERM');

  fs.readFileSync = () => { const err = new Error('i/o error'); err.code = 'EIO'; throw err; };
  assert.strictEqual(installer.asarIntegrityFuse(), 'unknown', 'Should return "unknown" when binary read throws EIO');

  // 3. inspect() behavior on Linux
  const dummyArchive = makeMinimalAsar();

  // Fuse 'on' -> error
  fs.readFileSync = () => makeFuseBuffer('00001');
  let report = installer.inspect(dummyArchive, '', '');
  assert(
    report.errors.includes('Electron ASAR integrity validation is enabled for this build'),
    'inspect() should push error when Linux fuse is "on"'
  );

  // Fuse 'unknown' on Linux -> warning mentioning 'antigravity binary'
  fs.existsSync = () => false;
  report = installer.inspect(dummyArchive, '', '');
  assert(
    report.warnings.includes('could not read Electron fuses from antigravity binary'),
    'inspect() should push warning mentioning antigravity binary on Linux when fuse is unknown'
  );
  assert(
    !report.warnings.some((w) => w.includes('Antigravity.exe')),
    'inspect() should not mention Antigravity.exe on Linux'
  );

  // Fuse 'unknown' on Windows -> warning mentioning 'Antigravity.exe'
  Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
  fs.existsSync = () => false;
  report = installer.inspect(dummyArchive, '', '');
  assert(
    report.warnings.includes('could not read Electron fuses from Antigravity.exe'),
    'inspect() should push warning mentioning Antigravity.exe on Windows when fuse is unknown'
  );
} finally {
  Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  fs.existsSync = originalExists;
  fs.readFileSync = originalReadFileSync;
}

// Test 6: Document viewer CSS resets for PDF and text previewers
const asciiSource = fs.readFileSync(path.resolve(__dirname, '../ascii-wallpapers.js'), 'utf8');

const requiredSelectors = [
  'iframe',
  'embed',
  'object',
  '.pdfViewer',
  '.textLayer',
  '[class*="pdf" i]',
  '.monaco-editor'
];

for (const selector of requiredSelectors) {
  assert(
    asciiSource.includes(selector),
    `ascii-wallpapers.js must declare viewer reset selector: ${selector}`
  );
}

assert(
  asciiSource.includes('text-shadow: none !important') || asciiSource.includes('text-shadow:none!important'),
  'ascii-wallpapers.js must reset text-shadow on viewers'
);

assert(
  asciiSource.includes('isolation: isolate') || asciiSource.includes('isolation:isolate'),
  'ascii-wallpapers.js must isolate viewer stacking context'
);

assert(
  asciiSource.includes('color: initial') || asciiSource.includes('color:initial'),
  'ascii-wallpapers.js must reset color on document viewers'
);

// Assert viewer reset is present in both stylesheet branches of appearance()
const appearanceMatch = asciiSource.match(/function appearance\([^)]*\)\s*\{([\s\S]*?)\s+function apply/);
assert(appearanceMatch, 'appearance() function must exist in ascii-wallpapers.js');
const appearanceBody = appearanceMatch[1];
const resetMatches = appearanceBody.match(/\$\{viewerReset\}/g) || [];
assert(
  appearanceBody.includes('viewerReset') && resetMatches.length >= 2,
  'viewerReset must be included in both the wallpaper-only and full recolor stylesheet branches'
);

// Test 7: Verify Antigravity 2.30.0+ inset container transparency rules in ascii-wallpapers.js
const insetMatches = appearanceBody.match(/\.agy-sheet\[data-sheet-inset\]\s*\[data-main-content-body\]/g) || [];
assert(
  insetMatches.length >= 2,
  'inset container transparency rule must be included in both the wallpaper-only and full recolor stylesheet branches'
);
assert(
  appearanceBody.includes('.agy-inset-shell [data-side-panel-body]'),
  'appearance() must include transparency rules for .agy-inset-shell [data-side-panel-body]'
);

// Test 8: Verify frosted glass surface refinements in ascii-wallpapers.js
assert(
  appearanceBody.includes('.border-menu-border') && appearanceBody.includes('[role="menu"]'),
  'appearance() must include frosted menu dropdown styling'
);
assert(
  appearanceBody.includes('.agy-sidebar-row.bg-sidebar-secondary'),
  'appearance() must include frosted active sidebar item styling'
);
assert(
  appearanceBody.includes('.agy-row-actions::before'),
  'appearance() must neutralize the opaque .agy-row-actions::before pseudo-element'
);

// Test 9: Verify dynamic text truncation on hover/active
assert(
  appearanceBody.includes('.agy-sidebar-row:hover > div:nth-child(2)'),
  'appearance() must include dynamic text truncation on .agy-sidebar-row hover'
);
assert(
  /padding-right:\s*76px/.test(appearanceBody),
  'appearance() must allocate padding-right for floating actions to prevent text collision'
);

// Test 10: Verify sidebar and header share the same glass recipe (30% tint, 10px blur) in both branches
const compactAppearance = appearanceBody.replace(/\s+/g, ' ');
const sidebarDecls = [...compactAppearance.matchAll(/nav\.bg-sidebar\s*\{((?:[^{}]|\$\{[^}]+\})*)\}/g)].map((m) => m[1]);
const headerDecls = [...compactAppearance.matchAll(/\.agy-shell\s*>\s*\.shrink-0\s*\{((?:[^{}]|\$\{[^}]+\})*)\}/g)].map((m) => m[1]);
assert(sidebarDecls.length >= 2 && headerDecls.length >= 2, 'appearance() must style sidebar and header in both full-recolor and wallpaper-only branches');
for (const decl of [...sidebarDecls, ...headerDecls]) {
  assert(
    /background-color:\s*color-mix\(in srgb,\s*\$\{t\.chrome\}\s*30%,\s*transparent\)\s*!important/.test(decl) &&
    /backdrop-filter:\s*blur\(10px\)\s*!important/.test(decl) &&
    /-webkit-backdrop-filter:\s*blur\(10px\)\s*!important/.test(decl),
    'appearance() must give sidebar and .agy-shell > .shrink-0 header matching glass recipe'
  );
}

// Test 11: Verify the header has no bottom border, so header and sidebar read as one block
for (const decl of headerDecls) {
  assert(
    /border-bottom:\s*0\s*!important/.test(decl) && !/border-bottom:\s*[1-9]/.test(decl),
    'appearance() must keep border-bottom: 0 on .agy-shell > .shrink-0'
  );
}

// Test 12: Verify calm titlebar zone prevents bright character bleeding into header
const scenesSource = fs.readFileSync(path.join(__dirname, '..', 'wallpaper-scenes.js'), 'utf8');
assert(
  scenesSource.includes('topH') && scenesSource.includes('ey <= 0'),
  'wallpaper-scenes.js must define topH titlebar calm boundary and suppress glyph rendering when ey <= 0'
);
assert(
  asciiSource.includes('topHeight') && asciiSource.includes('.agy-shell > .shrink-0'),
  'ascii-wallpapers.js must calculate topHeight from .agy-shell > .shrink-0 and pass it into calmBox'
);

// Test 13: Verify themed window controls overlay color (opaque t.chrome on Windows to avoid black cutout, #00000000 elsewhere)
assert(
  /color:\s*isWin\s*\?\s*t\.chrome\s*:\s*['"]#00000000['"]/.test(asciiSource),
  'ascii-wallpapers.js must set t.chrome on Windows (preventing black cutout) and #00000000 elsewhere for titleBarOverlay'
);

// Test 13b: quotaGroups merges Low/Medium/High variants, keeps the lowest fraction, and treats a missing fraction as 0
const quotaMatch = asciiSource.match(/const hasQuota[\s\S]*?function quotaGroups\([\s\S]*?\r?\n  \}\r?\n/);
assert(quotaMatch, 'quotaSummary() and quotaGroups() must exist in ascii-wallpapers.js');
const { quotaSummary, quotaGroups } = new Function(quotaMatch[0] + 'return {quotaSummary,quotaGroups};')();

// Test 13c: quotaSummary keeps server group order, labels windows, and takes the tighter limit per group
const summary = quotaSummary([
  { displayName: 'Gemini Models', description: 'Flash, Pro', buckets: [
    { window: 'weekly', remainingFraction: 0.97, resetTime: '2026-11-14T13:43:15Z' },
    { window: '5h', resetTime: '2026-11-11T00:34:52Z' }
  ] },
  { displayName: 'Claude and GPT models', buckets: [{ window: 'weekly', remainingFraction: 1, resetTime: '2026-11-17T19:34:52Z' }] },
  { displayName: 'Empty', buckets: [{}] }
]);
assert.deepStrictEqual(summary.map(g => [g.name, g.left]), [['Gemini Models', 0], ['Claude and GPT models', 1]]);
assert.deepStrictEqual(summary[0].buckets.map(b => [b.label, b.left]), [['Weekly', 0.97], ['5-hour', 0]]);
assert.strictEqual(summary[0].info, 'Flash, Pro');
assert.deepStrictEqual(quotaSummary(undefined), []);
const groups = quotaGroups([
  { label: 'Claude Opus 5.5 (Low)', quotaInfo: { remainingFraction: 0.8, resetTime: '2026-11-11T00:00:00Z' } },
  { label: 'Claude Opus 5.5 (High)', quotaInfo: { remainingFraction: 0.4, resetTime: '2026-11-11T00:00:00Z' } },
  { label: 'Gemini Flash', quotaInfo: { resetTime: '2026-11-12T00:00:00Z' } },
  { label: 'Unlimited', quotaInfo: {} },
  { label: 'No info' }
]);
assert.deepStrictEqual(groups.map(g => [g.name, g.left]), [['Gemini Flash', 0], ['Claude Opus 5.5', 0.4]]);
assert.strictEqual(groups[1].buckets[0].reset, Date.parse('2026-11-11T00:00:00Z'));
assert.deepStrictEqual(quotaGroups(undefined), []);

// Test 14 (Task 1): atlases LRU cap, draw() frameKey strength skip, and scene refactor parity
const themesMatch = asciiSource.match(/const themes=\[([\s\S]*?)\r?\n\s*\];/);
assert(themesMatch, 'themes array must exist in ascii-wallpapers.js');
const allThemes = new Function('return [' + themesMatch[1] + '];')();
const themeById = Object.fromEntries(allThemes.map(t => [t.id, t]));

function createSceneHarness() {
  let fillTextCalls = 0, layerClears = 0, layerDraws = 0, mainDraws = 0, hashVal = 2166136261, recordOps = false;
  const mainAlphas = [];
  const mixStr = s => { for (let i = 0; i < s.length; i++) { hashVal ^= s.charCodeAt(i); hashVal = Math.imul(hashVal, 16777619) >>> 0; } };
  const mixNum = n => { hashVal ^= (Math.round(n * 1000) | 0); hashVal = Math.imul(hashVal, 16777619) >>> 0; };
  const makeCtx = (canvas, isMain) => {
    const ctx = {
      canvas, font: '', textAlign: '', textBaseline: '', fillStyle: '', strokeStyle: '', lineWidth: 0, globalAlpha: 1,
      getTransform: () => ({ a: 1 }), scale() {},
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect(x, y) { if (recordOps && !isMain) { mixStr('fr:' + ctx.fillStyle); mixNum(ctx.globalAlpha); mixNum(x); mixNum(y); } },
      beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, stroke() {},
      fillText() { fillTextCalls++; },
      clearRect(x, y) { if (!isMain) layerClears++; if (recordOps && !isMain) { mixStr('cr'); mixNum(x); mixNum(y); } },
      drawImage(img, a, b, c, d, dx, dy) {
        if (isMain) { mainDraws++; mainAlphas.push(ctx.globalAlpha); }
        else { layerDraws++; if (recordOps) { mixStr('di'); mixNum(ctx.globalAlpha); mixNum(a); mixNum(b); mixNum(dx); mixNum(dy); } }
      },
      save() {}, restore() {}
    };
    return ctx;
  };
  const doc = { createElement: () => { const c = { width: 0, height: 0, getContext: () => makeCtx(c, false) }; return c; } };
  const drawFn = new Function('document', scenesSource + '\nreturn drawAsciiScene;')(doc);
  return {
    drawFn,
    makeMainCtx: (w, h) => makeCtx({ width: w, height: h }, true),
    resetCounters() { fillTextCalls = 0; layerClears = 0; layerDraws = 0; mainDraws = 0; mainAlphas.length = 0; },
    startHash() { hashVal = 2166136261; recordOps = true; },
    endHash() { recordOps = false; return hashVal.toString(16); },
    counts: () => ({ fillTextCalls, layerClears, layerDraws, mainDraws, mainAlphas: [...mainAlphas] })
  };
}

{
  const h = createSceneHarness();
  const mainCtx = h.makeMainCtx(160, 100);
  for (let i = 0; i < 40; i++) h.drawFn(mainCtx, 160, 100, allThemes[i], 0, 1, null, { glyphs: 'ascii', scale: 'normal' });

  h.resetCounters();
  h.drawFn(mainCtx, 160, 100, allThemes[39], 0.2, 1, null, { glyphs: 'ascii', scale: 'normal' });
  assert.strictEqual(h.counts().fillTextCalls, 0, 'Recent atlas (#39) must remain cached within MAX_ATLASES=32');

  h.resetCounters();
  h.drawFn(mainCtx, 160, 100, allThemes[0], 0.2, 1, null, { glyphs: 'ascii', scale: 'normal' });
  assert(h.counts().fillTextCalls > 0, 'Oldest atlas (#0) must be evicted once cache exceeds MAX_ATLASES=32');
}

{
  const h = createSceneHarness();
  const mainCtx = h.makeMainCtx(320, 200);
  const calm = { l: 80, r: 240, t: 38 };
  const fx = { energy: 0.4, pulse: 0.3, glyphs: 'ascii', scale: 'normal' };

  h.drawFn(mainCtx, 320, 200, themeById.sakura, 0, 1, calm, fx);
  h.resetCounters();
  h.drawFn(mainCtx, 320, 200, themeById.sakura, 0, 0.55, calm, fx);
  const c1 = h.counts();
  assert.strictEqual(c1.layerClears, 0, 'strength-only redraw at seconds=0 must skip Pass 1/Pass 2 clears');
  assert.strictEqual(c1.layerDraws, 0, 'strength-only redraw at seconds=0 must skip Pass 1/Pass 2 draws');
  assert.strictEqual(c1.mainDraws, 2, 'strength-only redraw must still composite bg and layer');
  assert(Math.abs(c1.mainAlphas[1] - 0.55) < 1e-6, 'layer blit must use updated strength alpha');

  h.resetCounters();
  h.drawFn(mainCtx, 320, 200, themeById.zen, 0, 0.55, calm, fx);
  assert(h.counts().layerClears > 0, 'theme change with matching time must invalidate frameKey');
}

{
  const expectedHashes = {
    sakura: 'c25741b3', blueprint: '9e695031', neon: '71af3eed', blackhole: '9a88cb45',
    volcano: 'bb9af405', radar: 'ad6efbe1', saturn: '85b92326', stainedglass: '67efd63a',
    reef: '6e5ee940', oasis: '9f8b63a7', windmills: '5aed6fff', island: '857010b7', zen: 'c8c68788'
  };
  for (const [id, expected] of Object.entries(expectedHashes)) {
    const h = createSceneHarness();
    const mainCtx = h.makeMainCtx(640, 360);
    h.startHash();
    h.drawFn(mainCtx, 640, 360, themeById[id], 1.25, 1, { l: 160, r: 480, t: 38 }, { energy: 0.4, pulse: 0.3, glyphs: 'ascii', scale: 'normal' });
    assert.strictEqual(h.endHash(), expected, `Refactored scene "${id}" must match exact baseline draw ops`);
  }
}

// Test 15 (Task 2): UI runtime optimizations (positionTrigger, modeNodes, ResizeObserver rAF, visibilitychange, previews)
function createUiHarness(initialHidden = false, opts = {}) {
  const queryLogs = [], timers = [], intervals = [], rafQueue = [], docListeners = {}, winListeners = {}, drawCalls = [], overlayCalls = [];
  let mutCb = null, mutDisconnects = 0, resizeCb = null, resizeDisconnects = 0, nextId = 1, focusedEl = null;

  const parseSimple = sel => {
    const trimmed = sel.trim();
    const parts = trimmed.split(/\s+/);
    const matchesPart = (el, part) => {
      if (part === '>') return true;
      let s = part, notHidden = false;
      if (s.includes(':not([hidden])')) { notHidden = true; s = s.replace(':not([hidden])', ''); }
      if (notHidden && (el.hidden || el.attributes.hidden !== undefined)) return false;
      const attrM = s.match(/\[([^\]*=]+)(\*)?(?:=(?:"([^"]*)"|([^\]]*)))?\]/);
      let base = s;
      if (attrM) {
        base = s.slice(0, attrM.index);
        const rawVal = attrM[1] === 'hidden' ? (el.hidden ? '' : undefined) : el.attributes[attrM[1]];
        if (rawVal === undefined) return false;
        const expected = attrM[3] ?? attrM[4];
        if (expected !== undefined) {
          if (attrM[2] === '*') { if (!rawVal.includes(expected)) return false; }
          else if (rawVal !== expected) return false;
        }
      }
      if (base.startsWith('#')) return el.id === base.slice(1);
      if (base.startsWith('.')) return el.classList.contains(base.slice(1));
      if (base) return el.tagName.toLowerCase() === base.toLowerCase();
      return true;
    };
    const matchChain = el => {
      if (parts.length === 1) return matchesPart(el, parts[0]);
      if (parts.length === 3 && parts[1] === '>') return matchesPart(el, parts[2]) && el.parentNode && matchesPart(el.parentNode, parts[0]);
      if (parts.length === 2) {
        if (!matchesPart(el, parts[1])) return false;
        let p = el.parentNode;
        while (p) { if (matchesPart(p, parts[0])) return true; p = p.parentNode; }
        return false;
      }
      return false;
    };
    return matchChain;
  };
  const matchesSelector = (el, sel) => sel.split(',').some(s => parseSimple(s)(el));

  function makeEl(tag) {
    const classes = new Set();
    const elListeners = {};
    const el = {
      tagName: tag.toUpperCase(), nodeType: 1, children: [], parentNode: null,
      attributes: {}, dataset: {}, textContent: '', value: /^(input|textarea|select|option)$/i.test(tag) ? '' : undefined, hidden: false, disabled: false, checked: false,
      width: 0, height: 0, title: '', id: '', _rect: { left: 100, top: 8, width: 80, height: 24, right: 180, bottom: 32 },
      style: { _props: {}, setProperty(k, v) { this._props[k] = String(v); }, getPropertyValue(k) { return this._props[k] || ''; }, removeProperty(k) { delete this._props[k]; } },
      classList: {
        add: (...c) => c.forEach(x => classes.add(x)),
        remove: (...c) => c.forEach(x => classes.delete(x)),
        contains: c => classes.has(c)
      },
      get isConnected() { let p = this; while (p) { if (p === document.documentElement) return true; p = p.parentNode; } return false; },
      setAttribute(k, v) {
        el.attributes[k] = String(v);
        if (k === 'id') el.id = String(v);
        if (k === 'class') { classes.clear(); String(v).split(/\s+/).filter(Boolean).forEach(c => classes.add(c)); }
        if (k === 'hidden') el.hidden = true;
        if (k === 'width' || k === 'height') el[k] = Number(v);
        if (k.startsWith('data-')) el.dataset[k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())] = String(v);
      },
      removeAttribute(k) {
        delete el.attributes[k];
        if (k === 'hidden') el.hidden = false;
      },
      getAttribute: k => el.attributes[k] ?? null,
      toggleAttribute: (k, force) => { const has = el.attributes[k] !== undefined; if (force ?? !has) el.setAttribute(k, ''); else el.removeAttribute(k); },
      append(...nodes) { for (const n of nodes) { if (typeof n === 'string') el.textContent += n; else { n.parentNode = el; el.children.push(n); } } },
      prepend(...nodes) { for (let i = nodes.length - 1; i >= 0; i--) { const n = nodes[i]; n.parentNode = el; el.children.unshift(n); } },
      insertBefore(n, ref) {
        if (n.parentNode) n.parentNode.children = n.parentNode.children.filter(c => c !== n);
        n.parentNode = el;
        const i = ref ? el.children.indexOf(ref) : -1;
        if (i < 0) el.children.push(n); else el.children.splice(i, 0, n);
        return n;
      },
      remove() { if (el.parentNode) { el.parentNode.children = el.parentNode.children.filter(c => c !== el); el.parentNode = null; } },
      replaceChildren(...nodes) { for (const c of el.children) c.parentNode = null; el.children = []; el.append(...nodes); },
      querySelectorAll(sel) {
        if (el === document || el === document.body) queryLogs.push(sel);
        const out = [];
        const walk = n => { for (const c of n.children || []) { if (matchesSelector(c, sel)) out.push(c); walk(c); } };
        walk(el);
        return out;
      },
      querySelector: sel => el.querySelectorAll(sel)[0] || null,
      matches: sel => matchesSelector(el, sel),
      closest: sel => { let p = el; while (p && p.nodeType === 1) { if (matchesSelector(p, sel)) return p; p = p.parentNode; } return null; },
      contains: other => { let p = other; while (p) { if (p === el) return true; p = p.parentNode; } return false; },
      attachShadow() {
        const sr = makeEl('shadow-root');
        Object.defineProperty(sr, 'activeElement', { get: () => (focusedEl && sr.contains(focusedEl) ? focusedEl : null) });
        el.shadowRoot = sr;
        return sr;
      },
      addEventListener(n, fn) { (elListeners[n] ||= []).push(fn); },
      removeEventListener(n, fn) { elListeners[n] = (elListeners[n] || []).filter(f => f !== fn); },
      dispatchEvent(ev) {
        const eventObj = { target: el, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, composedPath: () => [el, document.body], ...ev };
        if (eventObj.type === 'click') el.onclick?.(eventObj);
        (elListeners[eventObj.type] || []).forEach(f => f(eventObj));
      },
      focus() { focusedEl = el; }, scrollIntoView() {}, getBoundingClientRect: () => ({ ...el._rect }),
      getContext: () => ({ setTransform() {} }),
      animate() {}
    };
    return el;
  }

  const document = {
    readyState: 'complete', hidden: initialHidden, scripts: opts.scripts || [], cookie: opts.cookie || '',
    documentElement: null, head: null, body: null,
    createElement: makeEl,
    createRange: opts.createRange || (() => ({ selectNodeContents() {} })),
    execCommand: opts.execCommand || (() => {}),
    getElementById: id => document.documentElement.querySelector('#' + id),
    querySelectorAll: sel => { queryLogs.push(sel); return document.documentElement.querySelectorAll(sel); },
    querySelector: sel => document.querySelectorAll(sel)[0] || null,
    addEventListener(n, fn) { (docListeners[n] ||= []).push(fn); },
    removeEventListener(n, fn) { docListeners[n] = (docListeners[n] || []).filter(f => f !== fn); }
  };
  document.documentElement = makeEl('html');
  document.head = makeEl('head');
  document.body = makeEl('body');
  document.documentElement.append(document.head, document.body);

  const root = makeEl('div'); root.setAttribute('id', 'root');
  const shell = makeEl('div'); shell.setAttribute('class', 'agy-shell'); shell._rect = { left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 };
  const topBar = makeEl('div'); topBar.setAttribute('class', 'shrink-0'); topBar._rect = { left: 0, top: 0, width: 1200, height: 38, right: 1200, bottom: 38 };
  const openIdeBtn = makeEl('button'); openIdeBtn.textContent = 'Open IDE'; openIdeBtn._rect = { left: 950, top: 6, width: 70, height: 24, right: 1020, bottom: 30 };
  topBar.append(openIdeBtn);
  const sheet = makeEl('div'); sheet.setAttribute('class', 'agy-sheet'); sheet._rect = { left: 0, top: 38, width: 1200, height: 762, right: 1200, bottom: 800 };
  const darkExisting = makeEl('div'); darkExisting.setAttribute('class', opts.lightRoot ? 'light' : 'dark');
  shell.append(topBar, sheet, darkExisting);
  if (!opts.deferShell) root.append(shell);
  document.body.append(root);

  const store = { 'asciiWallpaperPreferences.v1': opts.initialPrefs || '', ...(opts.initialStore || {}) };
  const window = {
    innerWidth: opts.innerWidth || 1200, innerHeight: opts.innerHeight, devicePixelRatio: 1,
    self: opts.winSelf, top: opts.winTop,
    addEventListener(n, fn) { (winListeners[n] ||= []).push(fn); },
    removeEventListener(n, fn) { winListeners[n] = (winListeners[n] || []).filter(f => f !== fn); }
  };
  if (opts.setup) opts.setup({ document, root, shell, topBar, sheet, darkExisting, makeEl });
  const computedFn = opts.getComputedStyle || (() => ({ getPropertyValue: () => '' }));
  const useElectron = Boolean(opts.useElectron || opts.getPrefs || opts.savePrefs || opts.ipcInvoke);
  const ipcRenderer = {
    invoke: (ch, payload) => {
      if (ch === 'ascii-wallpapers:get') return opts.getPrefs ? opts.getPrefs() : Promise.resolve({ 'asciiWallpaperPreferences.v1': store['asciiWallpaperPreferences.v1'] });
      if (ch === 'ascii-wallpapers:save') return opts.savePrefs ? opts.savePrefs(payload) : Promise.resolve(true);
      if (opts.ipcInvoke) return opts.ipcInvoke(ch, payload);
      return Promise.resolve(null);
    }
  };
  const winAPI = opts.windowAPI || { setTitleBarOverlay: c => { overlayCalls.push(c); return Promise.resolve(); } };
  const sandbox = {
    window, document, navigator: { platform: 'Win32', userAgent: 'Chrome' }, devicePixelRatio: 1,
    get innerWidth() { return window.innerWidth; },
    get innerHeight() { return window.innerHeight; },
    location: { origin: opts.origin || 'https://example.invalid' },
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: el => computedFn(el),
    getSelection: opts.getSelection || (() => ({ removeAllRanges() {}, addRange() {} })),
    fetch: opts.fetch || (() => Promise.reject(new Error('unmocked fetch'))),
    AbortController: opts.AbortController || globalThis.AbortController,
    electron_1: useElectron ? { ipcRenderer } : undefined,
    electronNativeAPI: winAPI,
    HTMLTextAreaElement: opts.HTMLTextAreaElement || (() => { const C = class {}; Object.defineProperty(C.prototype, 'value', { configurable: true, set(v) { Object.defineProperty(this, 'value', { value: String(v), writable: true, configurable: true, enumerable: true }); } }); return C; })(),
    Event: class { constructor(type, init = {}) { this.type = type; Object.assign(this, init); } },
    MutationObserver: class { constructor(cb) { mutCb = cb; } observe() {} disconnect() { mutDisconnects++; } },
    ResizeObserver: class { constructor(cb) { resizeCb = cb; } observe() {} disconnect() { resizeDisconnects++; } },
    requestAnimationFrame: cb => { const id = nextId++; rafQueue.push({ id, cb }); return id; },
    cancelAnimationFrame: id => { const i = rafQueue.findIndex(x => x.id === id); if (i >= 0) rafQueue.splice(i, 1); },
    setTimeout: (cb, ms) => { const id = nextId++; timers.push({ id, cb, ms }); return id; },
    clearTimeout: id => { const i = timers.findIndex(x => x.id === id); if (i >= 0) timers.splice(i, 1); },
    setInterval: (cb, ms) => { const id = nextId++; intervals.push({ id, cb, ms }); return id; },
    clearInterval: id => { const i = intervals.findIndex(x => x.id === id); if (i >= 0) intervals.splice(i, 1); },
    performance: { now: () => 100 },
    drawAsciiScene: (ctx, w, h, t, s, str, calm, fx) => { drawCalls.push({ w, h, id: t.id, calm, fx }); }
  };
  new Function(...Object.keys(sandbox), asciiSource)(...Object.values(sandbox));
  return {
    document, window, store, root, shell, topBar, sheet, openIdeBtn, darkExisting, makeEl, queryLogs, drawCalls, overlayCalls, timers, intervals, ipcRenderer,
    setFocused(el) { focusedEl = el; },
    getObservers: () => ({ mutDisconnects, resizeDisconnects, hasMutCb: !!mutCb, rafLen: rafQueue.length, timerLen: timers.length, intervalLen: intervals.length }),
    flushRaf(now = 200) { const cur = rafQueue.splice(0); cur.forEach(x => x.cb(now)); return cur.length; },
    flushTimers() { const cur = timers.splice(0); cur.forEach(x => x.cb()); },
    triggerMut: (added = []) => { mutCb?.([{ addedNodes: added }]); },
    triggerResize: () => { resizeCb?.(); },
    fireDoc: (ev, data = {}) => { (docListeners[ev] || []).forEach(f => f({ target: document.body, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, composedPath: () => [document.body], ...data })); },
    fireWin: (ev, data = {}) => { (winListeners[ev] || []).forEach(f => f({ preventDefault() {}, ...data })); },
    getHost: () => document.getElementById('agy-ascii-controls')
  };
}

{
  const ui = createUiHarness(false);
  ui.queryLogs.length = 0;
  for (let i = 0; i < 5; i++) {
    ui.triggerMut([]);
    ui.flushTimers();
  }
  assert(!ui.queryLogs.some(s => s.includes('div')), 'positionTrigger must never query document-wide div elements while Open IDE is anchored');
  assert.strictEqual(ui.queryLogs.filter(s => s.includes('Open') || s.includes('role="button"')).length, 0, 'Cached connected Open IDE button must avoid re-querying across mutation ticks');

  ui.openIdeBtn.remove();
  ui.triggerMut([]);
  ui.flushTimers();
  assert(ui.queryLogs.some(s => s.includes('button, a, [role="button"]')), 'Detached Open IDE anchor must invalidate and re-query cleanly');
}

{
  const ui = createUiHarness(false);
  ui.darkExisting.remove();
  const darkNew = ui.makeEl('div'); darkNew.setAttribute('class', 'dark');
  ui.shell.append(darkNew);
  ui.triggerMut([darkNew]);
  ui.flushTimers();
  assert(darkNew.classList.contains('light'), 'Newly mounted #root .dark node must receive theme mode class (clouds -> light)');
  // If modeNodes pruned darkExisting while detached, re-attaching it cleanly avoids touching its classes on Off reset
  ui.darkExisting.classList.remove('light'); ui.darkExisting.classList.add('custom-marker');
  ui.shell.append(ui.darkExisting);
  ui.getHost().shadowRoot.querySelector('.reset').dispatchEvent({ type: 'click' });
  assert(ui.darkExisting.classList.contains('custom-marker') && !ui.darkExisting.classList.contains('dark'), 'Pruned detached nodes must not be retained or restored on reset');
  assert(darkNew.classList.contains('dark') && !darkNew.classList.contains('light'), 'Connected newly mounted node must restore its original .dark class on reset');
}

{
  const ui = createUiHarness(false);
  ui.drawCalls.length = 0;
  ui.triggerResize(); ui.triggerResize(); ui.triggerResize();
  assert.strictEqual(ui.drawCalls.length, 0, 'ResizeObserver callbacks must defer rendering to coalesced rAF');
  ui.flushRaf(116);
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 1200).length, 1, 'Coalesced rAF must render main scene exactly once');

  ui.drawCalls.length = 0;
  ui.document.hidden = true;
  ui.fireDoc('visibilitychange');
  assert.strictEqual(ui.drawCalls.length, 0, 'visibilitychange to hidden must not render a wasted frame');
  ui.document.hidden = false;
  ui.fireDoc('visibilitychange');
  assert.strictEqual(ui.drawCalls.length, 1, 'visibilitychange back to visible must render immediately');
}

{
  const ui = createUiHarness(false);
  const sr = ui.getHost().shadowRoot;
  ui.drawCalls.length = 0;
  sr.querySelector('.trigger').dispatchEvent({ type: 'click' });
  // Theme sections start collapsed, so opening the picker must not stamp any preview yet.
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length, 0, 'Collapsed outline sections must not draw previews on open');
  ui.flushRaf(116);
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length, 0, 'Collapsed outline sections must not queue preview batches');
  const TOTAL = sr.querySelectorAll('.choice').length;
  assert(TOTAL >= 100, `Merged theme list must include the Extras themes (got ${TOTAL})`);
  const heads = sr.querySelectorAll('.sec-head');
  assert(heads.length >= 5, 'Theme picker must group themes into outline sections');

  // Expanding every section shows all cards: the active card is stamped synchronously, the rest in rAF batches.
  ui.drawCalls.length = 0;
  for (const h of heads) h.dispatchEvent({ type: 'click' });
  const initPreviewDraws = ui.drawCalls.filter(c => c.w === 160).length;
  assert.strictEqual(initPreviewDraws, 1, 'Expanding sections must draw only the active visible card synchronously');

  ui.drawCalls.length = 0;
  ui.flushRaf(116);
  const batch1 = ui.drawCalls.filter(c => c.w === 160).length;
  assert(batch1 >= 1 && batch1 <= 6, `First rAF preview batch must draw at most 6 stale cards (got ${batch1})`);

  // Drain all remaining preview batches (6 per rAF tick)
  for (let k = 0; k < Math.ceil(TOTAL / 6) + 2; k++) ui.flushRaf(116);
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length + initPreviewDraws, TOTAL, 'All preview cards must finish across rAF batches');

  // Search filter hiding/showing already-stamped cards must NOT redraw them
  ui.drawCalls.length = 0;
  const search = sr.querySelector('.search');
  search.value = 'sakura';
  search.dispatchEvent({ type: 'input' });
  search.value = '';
  search.dispatchEvent({ type: 'input' });
  ui.flushRaf(116);
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length, 0, 'Search filter changes must not redraw already-stamped previews');

  // Changing glyphs mid-queue must cancel the prior batch cleanly and re-stamp with the new key
  const glyphSel = sr.querySelector('.glyphs');
  ui.drawCalls.length = 0;
  glyphSel.value = 'braille';
  glyphSel.dispatchEvent({ type: 'change' });
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length, 1, 'Glyph change must immediately stamp active visible card');
  ui.flushRaf(116);
  const partialCount = ui.drawCalls.filter(c => c.w === 160).length;
  assert(partialCount <= 7, `Partial glyph queue batch expected <= 7 draws (got ${partialCount})`);
  ui.drawCalls.length = 0;
  glyphSel.value = 'blocks';
  glyphSel.dispatchEvent({ type: 'change' });
  for (let k = 0; k < Math.ceil(TOTAL / 6) + 2; k++) ui.flushRaf(116);
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length, TOTAL, 'Cancelling mid-queue and switching glyphs must re-stamp every card cleanly');
  const canvases = sr.querySelectorAll('.choice canvas');
  assert(canvases.length === TOTAL && canvases.every(c => c.dataset.previewKey === 'blocks'), 'Every preview canvas must carry final blocks previewKey');
}

{
  // Minor 1 & 2: single getBoundingClientRect on cache hit, and single document button query when topBar is absent
  const ui = createUiHarness(false);
  let rectReads = 0;
  ui.openIdeBtn.getBoundingClientRect = () => { rectReads++; return { ...ui.openIdeBtn._rect }; };
  ui.triggerMut([]);
  ui.flushTimers();
  assert.strictEqual(rectReads, 1, 'Cached triggerAnchor must read getBoundingClientRect once per layout tick');

  ui.topBar.remove();
  ui.openIdeBtn.remove();
  ui.queryLogs.length = 0;
  ui.triggerMut([]);
  ui.flushTimers();
  assert.strictEqual(ui.queryLogs.filter(s => s === 'button, a, [role="button"]').length, 1, 'Missing topBar must query document buttons once, not twice');
}

{
  // Minor 3: visibilitychange pauses/cancels queued previews while hidden and resumes remaining cards cleanly
  const ui = createUiHarness(false);
  const sr = ui.getHost().shadowRoot;
  sr.querySelector('.trigger').dispatchEvent({ type: 'click' });
  for (const h of sr.querySelectorAll('.sec-head')) h.dispatchEvent({ type: 'click' });
  const TOTAL = sr.querySelectorAll('.choice').length;
  ui.drawCalls.length = 0;
  ui.document.hidden = true;
  ui.fireDoc('visibilitychange');
  ui.flushRaf(116);
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length, 0, 'Hidden window must cancel queued preview rAF batches');
  ui.document.hidden = false;
  ui.fireDoc('visibilitychange');
  for (let k = 0; k < Math.ceil(TOTAL / 6) + 2; k++) ui.flushRaf(116);
  assert.strictEqual(ui.drawCalls.filter(c => c.w === 160).length, TOTAL - 1, 'Returning to visible must resume only the remaining unstamped preview cards');
}

const flushMicro = async () => { for (let i = 0; i < 32; i++) await Promise.resolve(); };
const deferred = () => { let resolve, reject; const p = new Promise((res, rej) => { resolve = res; reject = rej; }); return { p, resolve, reject }; };

async function runTrack2AsyncTests() {
  // Test 16 (Track 2 Task 1): quota serialization, abort/timeout, 401 retry, empty summary, offline UI, focus, timer cleanup
  {
    let step = 0, abortedCount = 0;
    const reqs = [];
    const ui = createUiHarness(false, {
      origin: 'https://127.0.0.1:43210',
      useElectron: true,
      fetch: (url, init = {}) => {
        if (init.signal) init.signal.addEventListener('abort', () => abortedCount++);
        if (url === '/') return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('"csrfToken":"tok1"') });
        if (step === 0) {
          if (url.includes('RetrieveUserQuotaSummary')) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: { groups: [{ displayName: 'Gemini', buckets: [{ window: 'weekly', remainingFraction: 0.5, resetTime: '2026-11-12T00:00:00Z' }] }] } }) });
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ userStatus: { userTier: { name: 'Pro' } } }) });
        }
        const d = deferred();
        reqs.push({ step, url, init, d });
        return d.p;
      }
    });
    await flushMicro();
    const sr = ui.getHost().shadowRoot;
    assert(sr.querySelectorAll('.quota span').some(c => c.textContent === '50%'), 'Initial load must show 50% quota');

    // Start req batch #1 (hangs), then start req batch #2 before #1 finishes
    step = 1;
    sr.querySelector('.quota-refresh').dispatchEvent({ type: 'click' });
    await flushMicro();
    assert(ui.timers.some(t => t.ms === 8000), 'In-flight loadQuota must arm 8000ms AbortController timeout');

    step = 2;
    sr.querySelector('.quota-refresh').dispatchEvent({ type: 'click' });
    await flushMicro();
    assert(abortedCount >= 2, 'Overlapping loadQuota must abort superseded fetch signals');

    // Resolve batch #2 cleanly with 85%
    for (const r of reqs.filter(x => x.step === 2)) {
      if (r.url.includes('RetrieveUserQuotaSummary')) r.d.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: { groups: [{ displayName: 'Gemini', buckets: [{ window: 'weekly', remainingFraction: 0.85, resetTime: '2026-11-12T00:00:00Z' }] }] } }) });
      else r.d.resolve({ ok: true, status: 200, json: () => Promise.resolve({ userStatus: { userTier: { name: 'Pro' } } }) });
    }
    await flushMicro();
    // Now resolve stale batch #1 late with 500 error; must NOT overwrite #2's 85% or mark stale
    for (const r of reqs.filter(x => x.step === 1)) r.d.resolve({ ok: false, status: 500, json: () => Promise.resolve(null) });
    await flushMicro();
    assert(sr.querySelector('.quota').getAttribute('data-stale') === null, 'Stale error from superseded request #1 must not overwrite newer #2 quota');
    assert(!ui.timers.some(t => t.ms === 8000), 'Completed loadQuota must clear its 8000ms timeout');

    // Timeout test + onAgents 3s timer cleanup + dispose abort
    step = 3;
    const beforeAbort = abortedCount;
    sr.querySelector('.quota-refresh').dispatchEvent({ type: 'click' });
    await flushMicro();
    const t8k = ui.timers.find(t => t.ms === 8000);
    assert(t8k, 'Active request must schedule 8000ms timeout');
    t8k.cb();
    await flushMicro();
    assert(abortedCount > beforeAbort, 'Firing 8000ms timeout must abort active fetch signal');

    await ui.ipcRenderer.invoke('agent:update-active-count', 1);
    await ui.ipcRenderer.invoke('agent:update-active-count', 0);
    assert(ui.timers.some(t => t.ms === 3000), 'Agent completion must schedule tracked 3000ms quota retry timer');
    ui.window.__agyAsciiDispose();
    assert(!ui.timers.some(t => t.ms === 3000), 'dispose() must clear 3000ms agent quota retry timer');
  }

  {
    // Non-ok token fetch -> 0 RPCs; 401 -> token refresh & 1x retry -> empty summary preserves cached quota; refresh preserves focus
    let tokAttempt = 0, rpcCalls = 0, mode = 'tokenFail';
    const seenHeaders = [];
    const ui = createUiHarness(false, {
      origin: 'https://127.0.0.1:43210',
      useElectron: true,
      fetch: (url, init = {}) => {
        if (url === '/') {
          if (mode === 'tokenFail') return Promise.resolve({ ok: false, status: 500, text: () => Promise.resolve('"csrfToken":"bad"') });
          tokAttempt++;
          return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(`"csrfToken":"tok_${tokAttempt}"`) });
        }
        rpcCalls++;
        seenHeaders.push(init.headers['x-codeium-csrf-token']);
        if (mode === 'retry401' && init.headers['x-codeium-csrf-token'] === 'tok_1') {
          return Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve(null) });
        }
        if (mode === 'emptySummary') {
          if (url.includes('RetrieveUserQuotaSummary')) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: {} }) });
          return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve(null) });
        }
        if (url.includes('RetrieveUserQuotaSummary')) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: { groups: [{ displayName: 'Gemini', buckets: [{ window: '5h', remainingFraction: 0.72, resetTime: '2026-11-12T00:00:00Z' }] }] } }) });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ userStatus: { userTier: { name: 'Pro' } } }) });
      }
    });
    await flushMicro();
    const sr = ui.getHost().shadowRoot;
    assert.strictEqual(rpcCalls, 0, 'Non-ok token fetch must not send RPC requests with empty csrf header');
    assert.strictEqual(sr.querySelector('.quota').hidden, true, 'First startup quota failure must retry silently without flashing Quota offline');
    for (let attempt = 0; attempt < 3; attempt++) {
      ui.flushTimers();
      await flushMicro();
    }
    assert.strictEqual(sr.querySelector('.quota').hidden, false, 'Persistent quota failure after startup retries must surface visible offline pill');

    // Clicking offline .quota chip opens empty quota panel even when quota.length === 0
    sr.querySelector('.quota').dispatchEvent({ type: 'click' });
    assert.strictEqual(sr.querySelector('.quota-list').hidden, false, 'Clicking offline .quota must open quota panel even when quota is empty');

    mode = 'retry401';
    sr.querySelector('.quota-refresh').focus();
    sr.querySelector('.quota-refresh').dispatchEvent({ type: 'click' });
    await flushMicro();
    assert(seenHeaders.includes('tok_2'), '401 response must refresh csrfToken and retry RPC once');
    assert(sr.activeElement && sr.activeElement.classList.contains('quota-refresh'), 'Refreshing quota from keyboard must preserve focus on .quota-refresh');

    // Closing quota popup before in-flight refresh completes must not refocus hidden .quota-refresh
    sr.querySelector('.quota-refresh').focus();
    sr.querySelector('.quota-refresh').dispatchEvent({ type: 'click' });
    ui.fireDoc('pointerdown');
    assert.strictEqual(sr.querySelector('.quota-list').hidden, true, 'Outside pointerdown must close quota popover');
    await flushMicro();
    assert.strictEqual(sr.activeElement, null, 'Completed refresh must not steal focus onto hidden .quota-refresh');

    mode = 'emptySummary';
    sr.querySelector('.quota-refresh').dispatchEvent({ type: 'click' });
    await flushMicro();
    assert(sr.querySelector('.quota').getAttribute('data-stale') !== null, 'Empty RetrieveUserQuotaSummary + failed GetUserStatus must set offline state');
    assert(sr.querySelector('.quota-item') !== null, 'Empty summary + failed status must preserve previously cached quota rows');
  }

  {
    // Antigravity 2.31.2: [REDACTED] GET /, agy_session_csrf_token 401 refresh, cookie '=' preservation, /quota disabled
    const seenTokens = [];
    const ui231 = createUiHarness(false, {
      origin: 'https://127.0.0.1:43210',
      initialStore: { agy_session_csrf_token: 'old_ls_tok' },
      scripts: [{ textContent: 'window.__APP_CONFIG__={"csrfToken":"[REDACTED]"};' }],
      fetch: (url, init = {}) => {
        if (url === '/') return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('{"csrfToken":"[REDACTED]"}') });
        seenTokens.push(init.headers['x-codeium-csrf-token']);
        if (init.headers['x-codeium-csrf-token'] === 'old_ls_tok') {
          ui231.store.agy_session_csrf_token = 'fresh_ls_tok';
          return Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve(null) });
        }
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: { groups: [{ displayName: 'Gemini', buckets: [{ window: '5h', remainingFraction: 0.9, resetTime: '2026-11-12T00:00:00Z' }] }] }, userStatus: { userTier: { name: 'Pro' } } }) });
      }
    });
    await flushMicro();
    assert(!seenTokens.includes('[REDACTED]'), 'quotaToken must ignore [REDACTED] placeholders');
    assert(seenTokens.includes('fresh_ls_tok'), 'quotaToken must retry 401 with refreshed agy_session_csrf_token');
    assert.strictEqual(ui231.getHost().shadowRoot.querySelector('.quota').hidden, false, 'Successful quota fetch must show .quota chip');

    const ce = ui231.makeEl('div');
    ce.setAttribute('contenteditable', 'true');
    ce.textContent = '/quota';
    ui231.sheet.append(ce);
    let preventedQuota = 0;
    ui231.fireDoc('keydown', { key: 'Enter', shiftKey: false, target: ce, preventDefault() { preventedQuota++; } });
    assert.strictEqual(preventedQuota, 0, '/quota in composer must not be intercepted');
    assert.strictEqual(ui231.getHost().shadowRoot.querySelector('.quota-list').hidden, true, '/quota in composer must not open .quota-list');
    ui231.window.__agyAsciiDispose();

    // Cookie fallback preserving trailing '='
    const seenCookieToks = [];
    const uiCookie = createUiHarness(false, {
      origin: 'https://127.0.0.1:43210',
      cookie: 'other=1; csrfToken=tok_cookie==',
      fetch: (url, init = {}) => {
        if (url === '/') return Promise.reject(new Error('should not hit GET / when cookie exists'));
        seenCookieToks.push(init.headers['x-codeium-csrf-token']);
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: { groups: [{ displayName: 'Gemini', buckets: [{ window: '5h', remainingFraction: 0.5, resetTime: '2026-11-12T00:00:00Z' }] }] }, userStatus: { userTier: { name: 'Pro' } } }) });
      }
    });
    await flushMicro();
    assert.strictEqual(seenCookieToks[0], 'tok_cookie==', 'document.cookie csrfToken= fallback must preserve = padding');
    uiCookie.window.__agyAsciiDispose();

    // Antigravity 2.41 Hub UI is served over http on loopback: quota must still load there
    let httpRpcs = 0;
    const uiHttp = createUiHarness(false, {
      origin: 'http://127.0.0.1:43210',
      cookie: 'csrfToken=tok_http',
      fetch: () => { httpRpcs++; return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: { groups: [] } }) }); }
    });
    await flushMicro();
    assert(httpRpcs > 0, 'quota must be requested on the http loopback Hub origin');
    uiHttp.window.__agyAsciiDispose();
  }

  // Test 17 (Track 2 Task 2): delayed originalChrome capture, Off-mode host palette, !full overlay, hover/artifact/bubble CSS
  {
    const ui = createUiHarness(false, {
      deferShell: true,
      initialPrefs: JSON.stringify({ theme: 'aurora', recolor: true }),
      getComputedStyle: el => ({
        getPropertyValue: k => el?.classList?.contains('agy-shell') ? (k === '--background' ? '#1e222a' : k === '--foreground' ? '#d8dee9' : '') : ''
      })
    });
    assert.strictEqual(ui.overlayCalls.length, 0, 'Delayed .agy-shell must not sample pre-shell body fallback chrome');
    ui.root.append(ui.shell);
    ui.triggerMut([ui.shell]);
    ui.flushTimers();
    assert.strictEqual(ui.overlayCalls.at(-1)?.color, '#0a1724', 'Active theme mount on Windows must set themed chrome titlebar overlay color');

    const sr = ui.getHost().shadowRoot;
    sr.querySelector('.reset').dispatchEvent({ type: 'click' });
    assert.deepStrictEqual(ui.overlayCalls.at(-1), { color: '#1e222a', symbolColor: '#d8dee9' }, 'Off mode must restore delayed .agy-shell chrome');
    assert.strictEqual(ui.getHost().style.colorScheme, 'dark', 'Dark host in Off mode must set dark colorScheme');
    const darkFg = ui.getHost().style.getPropertyValue('--aw-fg');
    const darkPanel = ui.getHost().style.getPropertyValue('--aw-panel');
    assert(darkFg && darkFg !== '#203645', 'Dark host in Off mode must not inherit clouds dark-on-light foreground');
    assert(darkPanel && darkPanel !== '#f1faff', 'Dark host in Off mode must not inherit clouds white panel');

    ui.darkExisting.setAttribute('class', 'light');
    sr.querySelector('[data-theme="aurora"]').dispatchEvent({ type: 'click' });
    sr.querySelector('.reset').dispatchEvent({ type: 'click' });
    assert.strictEqual(ui.getHost().style.colorScheme, 'light', 'Light host in Off mode must set light colorScheme');
    assert.notStrictEqual(ui.getHost().style.getPropertyValue('--aw-fg'), darkFg, 'Light host in Off mode must switch to light stock foreground');
    ui.window.__agyAsciiDispose();
  }

  {
    const uiNonFull = createUiHarness(false, { initialPrefs: JSON.stringify({ theme: 'clouds', recolor: false }) });
    assert.deepStrictEqual(uiNonFull.overlayCalls.at(-1), { color: '#b7e1f3', symbolColor: '#203645' }, '!full glass header on Windows must request themed chrome titlebar overlay');
    const cssNonFull = uiNonFull.document.getElementById('agy-ascii-style').textContent;
    assert(!cssNonFull.includes('#fff!important'), '!full action hover must use theme fg instead of hardcoded #fff');
    assert(!cssNonFull.includes('rgba(255,255,255,0.07)!important'), '!full sidebar hover must derive tint from t.fg');
    assert(cssNonFull.includes('.agy-user-bubble{color:var(--foreground);text-shadow:none}'), '!full must reset .agy-user-bubble shadow');
    assert(!/\[class\*="artifact" i\]\{isolation:isolate;color:initial\}/.test(cssNonFull), 'Artifacts must not inherit color:initial under viewerReset');

    const uiFull = createUiHarness(false, { initialPrefs: JSON.stringify({ theme: 'clouds', recolor: true }) });
    const cssFull = uiFull.document.getElementById('agy-ascii-style').textContent;
    assert(!cssFull.includes('#fff!important'), 'full action hover must use theme fg instead of hardcoded #fff');
    assert(!cssFull.includes('rgba(255,255,255,0.07)!important'), 'full sidebar hover must derive tint from t.fg');
    assert(cssFull.includes('.agy-user-bubble{color:var(--foreground);text-shadow:none}'), 'full must also reset .agy-user-bubble shadow and color');
    assert(!/\[class\*="artifact" i\]\{isolation:isolate;color:initial\}/.test(cssFull), 'full artifacts must keep isolation without color:initial');
  }

  // Test 18 (Track 2 Task 3): popover mutual exclusion, Escape ordering, focus fallback, clamping, Ctrl+Alt+W stopPropagation, .save-error, subframe/start/bfcache guards, ripple origin
  {
    let saveGate = deferred();
    let failSave = true;
    const ui = createUiHarness(false, {
      origin: 'https://127.0.0.1:43210',
      useElectron: true,
      innerWidth: 360,
      savePrefs: () => (failSave ? Promise.reject(new Error('disk full')) : saveGate.p),
      fetch: url => {
        if (url === '/') return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('"csrfToken":"t1"') });
        if (url.includes('RetrieveUserQuotaSummary')) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ response: { groups: [{ displayName: 'Gemini', buckets: [{ window: 'weekly', remainingFraction: 0.6, resetTime: '2026-11-12T00:00:00Z' }] }] } }) });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ userStatus: { userTier: { name: 'Pro' } } }) });
      }
    });
    await flushMicro();
    const sr = ui.getHost().shadowRoot;
    const trigger = sr.querySelector('.trigger');
    const panel = sr.querySelector('.panel');
    const quotaChip = sr.querySelector('.quota');
    const qList = sr.querySelector('.quota-list');

    // Mutual exclusion between .panel and .quota-list
    trigger.dispatchEvent({ type: 'click' });
    assert.strictEqual(panel.hidden, false, 'Clicking .trigger must open .panel');
    quotaChip.dispatchEvent({ type: 'click' });
    assert.strictEqual(qList.hidden, false, 'Clicking .quota must open .quota-list');
    assert.strictEqual(panel.hidden, true, 'Opening .quota-list must close .panel');

    // Viewport clamping on narrow window (innerWidth = 360, minWidth = 300 -> right <= 52 so left >= 8)
    assert(360 - parseInt(qList.style.right, 10) >= 300, `Narrow viewport .quota-list right (${qList.style.right}) must keep left >= 8px`);

    // Opening .panel closes .quota-list
    trigger.dispatchEvent({ type: 'click' });
    assert.strictEqual(panel.hidden, false);
    assert.strictEqual(qList.hidden, true, 'Opening .panel must close .quota-list');

    // Escape closes quota popup first without closing an unhidden panel or focusing trigger
    qList.hidden = false;
    panel.hidden = false;
    ui.fireDoc('keydown', { key: 'Escape' });
    assert.strictEqual(qList.hidden, true, 'Escape must close visible .quota-list');
    assert.strictEqual(panel.hidden, false, 'Escape closing .quota-list must not simultaneously close .panel');
    assert.strictEqual(sr.activeElement, quotaChip, 'Escape closing .quota-list must focus .quota');
    ui.fireDoc('keydown', { key: 'Escape' });
    assert.strictEqual(panel.hidden, true, 'Second Escape must close .panel');

    // Hidden active card fallback focus -> first visible card, then .search when zero match
    const search = sr.querySelector('.search');
    search.value = 'sakura';
    search.dispatchEvent({ type: 'input' });
    trigger.dispatchEvent({ type: 'click' });
    const firstVisible = sr.querySelectorAll('.choice').find(b => !b.hidden);
    assert(firstVisible, 'Search for sakura must leave at least one card visible');
    assert.strictEqual(sr.activeElement, firstVisible, 'Opening filtered panel when active theme is hidden must focus first visible card');
    trigger.dispatchEvent({ type: 'click' });
    search.value = 'zzzznonexistent';
    search.dispatchEvent({ type: 'input' });
    trigger.dispatchEvent({ type: 'click' });
    assert.strictEqual(sr.activeElement, search, 'Opening panel with zero visible cards must focus .search');

    // Ctrl+Alt+W stopPropagation
    let stopped = 0, prevented = 0;
    ui.fireDoc('keydown', { key: 'w', code: 'KeyW', ctrlKey: true, altKey: true, preventDefault() { prevented++; }, stopPropagation() { stopped++; } });
    assert(prevented === 1 && stopped === 1, 'Ctrl+Alt+W shortcut must call both preventDefault and stopPropagation');

    // Visible save-error banner shows on failure and clears on subsequent success; trigger surfaces error while panel is closed
    sr.querySelector('.close').dispatchEvent({ type: 'click' });
    sr.querySelector('[data-theme="aurora"]').dispatchEvent({ type: 'click' });
    await flushMicro();
    const saveErr = sr.querySelector('.save-error');
    assert(saveErr && saveErr.hidden === false && saveErr.textContent.length > 0, 'Save failure must reveal visible .save-error message');
    assert(trigger.getAttribute('data-save-error') !== null && /Could not save/i.test(trigger.title), 'Closed-panel save failure must surface cue on .trigger');
    failSave = false;
    saveGate.resolve(true);
    sr.querySelector('[data-theme="zen"]').dispatchEvent({ type: 'click' });
    await flushMicro();
    assert.strictEqual(saveErr.hidden, true, 'Successful save must hide .save-error banner');
    assert.strictEqual(trigger.getAttribute('data-save-error'), null, 'Successful save must clear .trigger error cue');
    ui.window.__agyAsciiDispose();
  }

  {
    // Nullable getSelection() during contenteditable /theme command must not throw
    const ceUi = createUiHarness(false, { getSelection: () => null });
    const ce = ceUi.makeEl('div');
    ce.setAttribute('contenteditable', 'true');
    ce.textContent = '/theme aurora';
    ceUi.sheet.append(ce);
    ceUi.fireDoc('keydown', { key: 'Enter', shiftKey: false, target: ce });
    assert.strictEqual(ceUi.document.body.dataset.awTheme, 'aurora', 'Contenteditable /theme must succeed even when getSelection() returns null');
    ceUi.window.__agyAsciiDispose();
  }

  {
    // Subframe guard: window.self !== window.top must abort installation immediately
    const sub = createUiHarness(false, { winSelf: { id: 'child' }, winTop: { id: 'top' } });
    assert.strictEqual(sub.getHost(), null, 'Subframe must not mount #agy-ascii-controls');
    assert.strictEqual(sub.window.__agyAsciiInstalled, undefined, 'Subframe must not set __agyAsciiInstalled');

    // Dispose before async native.get() resolves must prevent DOM/observer setup after await
    const slowPrefs = deferred();
    const early = createUiHarness(false, { useElectron: true, getPrefs: () => slowPrefs.p });
    early.window.__agyAsciiDispose();
    slowPrefs.resolve({ 'asciiWallpaperPreferences.v1': JSON.stringify({ theme: 'aurora' }) });
    await flushMicro();
    assert.strictEqual(early.getHost(), null, 'Dispose before native.get() resolves must skip DOM mount');
    assert.strictEqual(early.getObservers().hasMutCb, false, 'Dispose before native.get() resolves must skip MutationObserver');

    // Persisted pagehide/pageshow pauses and resumes; non-persisted pagehide disposes cleanly
    let bfFetches = 0;
    const bf = createUiHarness(false, {
      origin: 'https://127.0.0.1:43210',
      useElectron: true,
      initialPrefs: JSON.stringify({ theme: 'aurora', paused: false }),
      fetch: () => { bfFetches++; return Promise.reject(new Error('offline')); }
    });
    await flushMicro();
    assert(bf.getObservers().rafLen > 0, 'Active unpaused theme must schedule rAF');
    bf.fireWin('pagehide', { persisted: true });
    let obs = bf.getObservers();
    assert.strictEqual(obs.rafLen, 0, 'Persisted pagehide must cancel rAF');
    assert.strictEqual(obs.intervalLen, 0, 'Persisted pagehide must clear quota interval');
    assert(obs.mutDisconnects >= 1 && obs.resizeDisconnects >= 1, 'Persisted pagehide must disconnect observers');
    assert(bf.getHost() !== null, 'Persisted pagehide must keep host for bfcache restore');

    const beforeSuspendedClick = bfFetches;
    bf.getHost().shadowRoot.querySelector('.quota').dispatchEvent({ type: 'click' });
    await flushMicro();
    assert.strictEqual(bfFetches, beforeSuspendedClick, 'loadQuota() must bail while bfcache-suspended');

    // Detached shell replaced before pageshow must remount immediately onto new .agy-shell
    bf.shell.remove();
    const newShell = bf.makeEl('div');
    newShell.setAttribute('class', 'agy-shell');
    newShell._rect = { left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 };
    const newSheet = bf.makeEl('div');
    newSheet.setAttribute('class', 'agy-sheet');
    newSheet._rect = { left: 0, top: 38, width: 1200, height: 762, right: 1200, bottom: 800 };
    newShell.append(newSheet);
    bf.root.append(newShell);

    bf.fireWin('pageshow', { persisted: true });
    obs = bf.getObservers();
    assert(obs.rafLen > 0, 'Persisted pageshow must resume rAF loop');
    assert(obs.intervalLen > 0, 'Persisted pageshow must restart quota interval');
    assert(newShell.querySelector('#agy-ascii-scene') !== null, 'Persisted pageshow after shell replacement must mount canvas onto new .agy-shell');

    bf.fireWin('pagehide', { persisted: false });
    assert.strictEqual(bf.getHost(), null, 'Non-persisted pagehide must dispose host DOM');
    assert.strictEqual(bf.window.__agyAsciiInstalled, false, 'Non-persisted pagehide must reset __agyAsciiInstalled');
  }

  {
    // Sentinel calm = { l: -1, r: -1, t: 38 } finish ripple must center on screen midpoint just like calm = null
    const fx = { energy: 0, pulse: 0.8, glyphs: 'ascii', scale: 'normal' };
    const hNull = createSceneHarness();
    hNull.startHash();
    hNull.drawFn(hNull.makeMainCtx(640, 360), 640, 360, themeById.aurora, 0, 1, null, fx);
    const expectedHash = hNull.endHash();

    const hSentinel = createSceneHarness();
    hSentinel.startHash();
    hSentinel.drawFn(hSentinel.makeMainCtx(640, 360), 640, 360, themeById.aurora, 0, 1, { l: -1, r: -1, t: 38 }, fx);
    assert.strictEqual(hSentinel.endHash(), expectedHash, 'Sentinel calm={l:-1,r:-1} finish ripple must center at midpoint matching calm=null');
  }

  // Test 19 (Track 3 Task 1): wallpapers-main.js sender/origin validation, JSON/theme allowlist, atomic mkdirSync/tmp cleanup, ASI safety
  {
    const mainSource = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
    const vm = require('vm');
    assert.doesNotThrow(() => new vm.Script('const tailWithoutSemi = 1\n' + mainSource), 'wallpapers-main.js must compile safely after a non-semicolon expression');

    const loadMainHarness = (userDir, fsOverride = fs) => {
      const handlers = {};
      const mockElectron = {
        app: { getPath: () => userDir },
        ipcMain: { handle: (ch, fn) => { handlers[ch] = fn; } }
      };
      const fakeReq = id => (id === 'electron' ? mockElectron : id === 'fs' ? fsOverride : id === 'path' ? path : require(id));
      new Function('require', mainSource)(fakeReq);
      return handlers;
    };

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-main-'));
    try {
      const nestedUserDir = path.join(tmpRoot, 'nested', 'Antigravity');
      const handlers = loadMainHarness(nestedUserDir);
      const getFn = handlers['ascii-wallpapers:get'];
      const saveFn = handlers['ascii-wallpapers:save'];
      assert(typeof getFn === 'function' && typeof saveFn === 'function', 'Handlers must register cleanly');

      const mainFrameObj = { url: 'https://127.0.0.1:43210/workbench.html', parent: null };
      const goodEvent = { senderFrame: mainFrameObj, sender: { mainFrame: mainFrameObj, getType: () => 'window' } };
      const untrustedEvents = [
        {},
        { senderFrame: { url: 'https://127.0.0.1:43210/', parent: {} }, sender: { mainFrame: mainFrameObj } },
        { senderFrame: { url: 'https://127.0.0.1:43210/', parent: null }, sender: { mainFrame: {} } },
        { senderFrame: mainFrameObj, sender: { mainFrame: mainFrameObj, getType: () => 'webview' } },
        { senderFrame: { url: 'https://evil.example/', parent: null }, sender: { mainFrame: mainFrameObj } },
        { senderFrame: { url: 'http://localhost:43210/', parent: null }, sender: { mainFrame: mainFrameObj } },
        { senderFrame: { url: 'http://127.0.0.1.evil.example:43210/', parent: null }, sender: { mainFrame: mainFrameObj } }
      ];
      for (const ev of untrustedEvents) {
        assert.throws(() => getFn(ev), /Unsupported wallpaper origin/, 'get must reject untrusted frame/webview/origin');
        assert.throws(() => saveFn(ev, { 'asciiWallpaperPreferences.v1': '{}' }), /Unsupported wallpaper origin/, 'save must reject untrusted frame/webview/origin');
      }

      const validPayload = overrides => JSON.stringify({ theme: 'aurora', intensity: 80, paused: false, ...overrides });
      for (const badRaw of ['{bad', 'null', '[]', '123', validPayload({ theme: 'unknownfoo' }), validPayload({ intensity: 10 })]) {
        assert.throws(() => saveFn(goodEvent, { 'asciiWallpaperPreferences.v1': badRaw }), /Invalid wallpaper preferences/, `Must reject invalid prefs: ${badRaw}`);
      }

      assert.deepStrictEqual(getFn(goodEvent), {}, 'Initial get with missing userData dir must return empty object');
      // Antigravity 2.41 serves the Hub UI over plain http on loopback; older builds used https.
      const httpFrame = { url: 'http://127.0.0.1:43210/', parent: null };
      const httpEvent = { senderFrame: httpFrame, sender: { mainFrame: httpFrame, getType: () => 'window' } };
      assert.doesNotThrow(() => getFn(httpEvent), 'get must accept the http loopback Hub origin');
      saveFn(goodEvent, { 'asciiWallpaperPreferences.v1': validPayload({ theme: 'off' }) });
      const savedOff = getFn(goodEvent);
      assert(JSON.parse(savedOff['asciiWallpaperPreferences.v1']).theme === 'off', 'Valid off preference must persist across missing userData dir');
      saveFn(goodEvent, { 'asciiWallpaperPreferences.v1': validPayload({ theme: 'aurora', glyphs: 'braille', scale: 'fine' }) });
      assert.strictEqual(JSON.parse(getFn(goodEvent)['asciiWallpaperPreferences.v1']).theme, 'aurora');
      const entriesAfter = fs.readdirSync(nestedUserDir);
      assert.deepStrictEqual(entriesAfter, ['ascii-wallpapers-preferences.json'], 'No temporary files may remain after save');

      // Concurrent/failed renameSync cleanup & non-fixed temp file name
      const writtenTemps = [], unlinkedTemps = [];
      const failFs = {
        ...fs,
        mkdirSync: () => {},
        writeFileSync: (p) => { writtenTemps.push(p); },
        renameSync: () => { const e = new Error('locked'); e.code = 'EBUSY'; throw e; },
        unlinkSync: (p) => { unlinkedTemps.push(p); }
      };
      const failHandlers = loadMainHarness(nestedUserDir, failFs);
      assert.throws(() => failHandlers['ascii-wallpapers:save'](goodEvent, { 'asciiWallpaperPreferences.v1': validPayload() }), /locked/);
      assert.strictEqual(writtenTemps.length, 1);
      assert.notStrictEqual(writtenTemps[0], path.join(nestedUserDir, 'ascii-wallpapers-preferences.json.tmp'), 'Temp file must not use fixed single-path .tmp name');
      assert.deepStrictEqual(unlinkedTemps, writtenTemps, 'Failed renameSync must unlink temporary file');

      // Verify theme allowlist parity against ascii-wallpapers.js
      const expectedIds = new Set(['off', ...allThemes.map(t => t.id)]);
      const disallowedHit = [];
      for (const id of expectedIds) {
        try { saveFn(goodEvent, { 'asciiWallpaperPreferences.v1': validPayload({ theme: id }) }); } catch { disallowedHit.push(id); }
      }
      assert.deepStrictEqual(disallowedHit, [], 'All 50 scene IDs plus off must be allowed by wallpapers-main.js');
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  }

  const buildSyntheticAsar = (fileMap) => {
    const chunks = [];
    let offset = 0;
    const files = {};
    const ensureDir = parts => {
      let cur = files;
      for (const d of parts) { cur[d] ||= { files: {} }; cur = cur[d].files; }
      return cur;
    };
    for (const [rel, val] of Object.entries(fileMap)) {
      const parts = rel.split('/'), name = parts.pop(), dir = ensureDir(parts);
      if (val.unpacked) { dir[name] = { size: val.size || 0, unpacked: true }; continue; }
      if (val.link) { dir[name] = { size: 0, link: val.link }; continue; }
      const buf = Buffer.isBuffer(val.buf) ? val.buf : Buffer.from(val.buf || '');
      const bs = val.blockSize || 4194304, blocks = [];
      for (let i = 0; i < buf.length; i += bs) blocks.push(require('crypto').createHash('sha256').update(buf.subarray(i, i + bs)).digest('hex'));
      if (val.corruptBlock && blocks.length) blocks[0] = '0'.repeat(64);
      dir[name] = {
        size: buf.length,
        offset: String(offset),
        integrity: { algorithm: 'SHA256', hash: require('crypto').createHash('sha256').update(buf).digest('hex'), blockSize: bs, blocks }
      };
      offset += buf.length;
      chunks.push(buf);
    }
    const json = Buffer.from(JSON.stringify({ files }));
    const padded = Math.ceil((4 + json.length) / 4) * 4;
    const head = Buffer.alloc(4 + padded);
    head.writeUInt32LE(padded, 0);
    head.writeUInt32LE(json.length, 4);
    json.copy(head, 8);
    const size = Buffer.alloc(8);
    size.writeUInt32LE(4, 0);
    size.writeUInt32LE(head.length, 4);
    return Buffer.concat([size, head, ...chunks]);
  };

  // Test 20 (Track 3 Task 2): ASAR parse bounds, Chromium Pickle 4+padded header alignment, multi-block SHA-256 verify, ASI safety, fuse schema/multi-slice/streaming
  {
    const vm = require('vm');

    // 1. repack() pickle header exact 4+padded alignment, multi-block file, unpacked/link entries, ASI semicolon injection
    const rawAsar = buildSyntheticAsar({
      'package.json': { buf: JSON.stringify({ productName: 'Antigravity', version: '2.31.0', main: 'dist/main.js' }) },
      'dist/main.js': { buf: 'const electron = require("electron"); const x = 1' },
      'dist/preload.js': { buf: 'const electron_1 = require("electron"); const y = 2' },
      'dist/asset.bin': { buf: Buffer.alloc(64, 7), blockSize: 16 },
      'native/addon.node': { unpacked: true, size: 12 },
      'native/link.txt': { link: 'target.txt' }
    });
    const outAsar = installer.repack(rawAsar, '(()=>{})()', '(()=>{})()');
    const hdrTotal = outAsar.readUInt32LE(4), hdrPayload = outAsar.readUInt32LE(8), jsonLen = outAsar.readUInt32LE(12);
    assert.strictEqual(hdrTotal, hdrPayload + 4, 'ASAR header pickle total size must equal payload size + 4 (no extra 4-byte padding)');
    assert(hdrPayload - 4 - jsonLen >= 0 && hdrPayload - 4 - jsonLen < 4, 'Trailing header pickle alignment padding must be 0..3 bytes');

    const hdrJson = JSON.parse(outAsar.subarray(16, 16 + jsonLen).toString('utf8'));
    assert.strictEqual(hdrJson.files.native.files['addon.node'].unpacked, true, 'Unpacked entry must remain untouched');
    assert.strictEqual(hdrJson.files.native.files['link.txt'].link, 'target.txt', 'Symlink entry must remain untouched');
    assert.strictEqual(hdrJson.files.dist.files['asset.bin'].integrity.blocks.length, 4, 'Multi-block integrity array must stay intact');

    // Verify no-semicolon bundles still compile cleanly after repack() injection
    const dataStart = 8 + hdrTotal;
    const mainItem = hdrJson.files.dist.files['main.js'];
    const preloadItem = hdrJson.files.dist.files['preload.js'];
    const repackedMain = outAsar.subarray(dataStart + Number(mainItem.offset), dataStart + Number(mainItem.offset) + mainItem.size).toString('utf8');
    const repackedPreload = outAsar.subarray(dataStart + Number(preloadItem.offset), dataStart + Number(preloadItem.offset) + preloadItem.size).toString('utf8');
    assert.doesNotThrow(() => new vm.Script(repackedMain), 'Repacked main.js ending without semicolon must compile');
    assert.doesNotThrow(() => new vm.Script(repackedPreload), 'Repacked preload.js ending without semicolon must compile');

    // 1b. Merged Extras: acrylic window hook in dist/utils.js, recovery from the old Extras pack, clean restore, no personal paths
    {
      const os = require('os');
      const readPacked = (bytes, p) => {
        const { header, dataStart } = installer.parse(bytes);
        let node = header;
        for (const part of p.split('/')) node = node.files[part];
        return bytes.subarray(dataStart + Number(node.offset), dataStart + Number(node.offset) + node.size).toString('utf8');
      };
      const curtain = 'const baseWin = new electron_1.BaseWindow({\n            ...baseWindowOptions,\n            backgroundColor: curtainColor,\n        });';
      const files = {
        'package.json': { buf: JSON.stringify({ productName: 'Antigravity', version: '2.39.0', main: 'dist/main.js' }) },
        'dist/main.js': { buf: 'const electron = require("electron");\n' },
        'dist/preload.js': { buf: 'const electron_1 = require("electron");\n' },
        'dist/utils.js': { buf: 'const electron_1 = require("electron");\nconst curtainColor = "#000";\nconst baseWindowOptions = {};\n' + curtain + '\n' }
      };
      const clean = buildSyntheticAsar(files);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-extras-merge-'));
      const asarPath = path.join(tmp, 'app.asar');
      fs.writeFileSync(asarPath, clean);
      const savedArgv = [...process.argv], savedLog = console.log, savedWarn = console.warn;
      console.log = () => {}; console.warn = () => {};
      try {
        process.argv = ['node', 'manage-wallpapers.cjs', 'install', asarPath];
        installer.main();
        const installed = fs.readFileSync(asarPath);
        const utils = readPacked(installed, 'dist/utils.js');
        assert(utils.includes("backgroundColor: '#00000000'") && !utils.includes('backgroundColor: curtainColor'), 'Install must make the window background transparent in dist/utils.js for Acrylic Glass');
        assert.doesNotThrow(() => new vm.Script(utils), 'Patched dist/utils.js must compile');
        assert(readPacked(installed, 'dist/preload.js').includes('Antigravity Extras'), 'Installed preload must carry the merged Extras module');

        // The old standalone Extras pack re-packed the archive on top of an install, so it no longer matches the receipt.
        const layered = buildSyntheticAsar({
          ...files,
          'dist/preload.js': { buf: readPacked(installed, 'dist/preload.js') + '\n// BEGIN CLEAN START SCREEN\n;void 0;\n// END CLEAN START SCREEN\n' },
          'dist/main.js': { buf: readPacked(installed, 'dist/main.js') }
        });
        fs.writeFileSync(asarPath, layered);
        installer.main();
        const reinstalled = fs.readFileSync(asarPath);
        assert(!readPacked(reinstalled, 'dist/preload.js').includes('BEGIN CLEAN START SCREEN'), 'Reinstall over the old Extras pack must start again from the clean backup');
        assert(reinstalled.equals(installed), 'Reinstall over the old Extras pack must produce the same archive as a fresh install');

        process.argv = ['node', 'manage-wallpapers.cjs', 'restore', asarPath];
        fs.writeFileSync(asarPath, layered);
        installer.main();
        assert(fs.readFileSync(asarPath).equals(clean), 'Uninstall must restore the original archive even with the old Extras pack on top');
      } finally {
        process.argv = savedArgv; console.log = savedLog; console.warn = savedWarn;
        fs.rmSync(tmp, { recursive: true, force: true });
      }
      const mainSrc = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
      assert(!/[A-Za-z]:\\\\Users\\\\|\/Users\/[^/'"]+\/|\/home\/[^/'"]+\//.test(mainSrc), 'wallpapers-main.js must not contain absolute user paths');
      assert(mainSrc.includes("withNative('audio'") && mainSrc.includes("withNative('dwm'"), 'Native helpers must be compiled on demand, not loaded from a fixed path');
    }

    // 2. parse() bounds checks
    assert(typeof installer.parse === 'function', 'parse() must be exported for validation testing');
    assert.throws(() => installer.parse(Buffer.from([4, 0, 0, 0])), /Unexpected ASAR format/, 'Short buffer (<16B) must throw Unexpected ASAR format');
    const trunc = Buffer.from(outAsar.subarray(0, 20));
    assert.throws(() => installer.parse(trunc), /Unexpected ASAR format/, 'Truncated ASAR past dataStart must throw Unexpected ASAR format');

    // 3. asarIntegrityFuse() schema check, bounds check, multi-slice Mach-O scan, and real >4MB streaming scan
    const sentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
    const sliceOff = makeFuseBuffer('00000');
    const sliceOn = makeFuseBuffer('00001');
    const badSchema = Buffer.concat([sentinel, Buffer.from([2, 5]), Buffer.from('00000')]);
    const oobLen = Buffer.concat([sentinel, Buffer.from([1, 99]), Buffer.from('00000')]);

    const prevRead = fs.readFileSync, prevExists = fs.existsSync, prevPlat = process.platform;
    const missingApp = path.join(os.tmpdir(), 'missing-appearance-fuse-fixture', 'Contents');
    try {
      Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });
      fs.existsSync = () => true;
      fs.readFileSync = () => badSchema;
      assert.strictEqual(installer.asarIntegrityFuse(missingApp), 'unknown', 'Fuse wire with schemaVersion !== 1 must return unknown');
      fs.readFileSync = () => oobLen;
      assert.strictEqual(installer.asarIntegrityFuse(missingApp), 'unknown', 'Fuse wire with out-of-bounds length must return unknown');
      fs.readFileSync = () => Buffer.concat([sliceOff, Buffer.from('FAT_ARCH_GAP'), sliceOn]);
      assert.strictEqual(installer.asarIntegrityFuse(missingApp), 'on', 'Multi-slice binary with fuse enabled in second slice must return on');
    } finally {
      Object.defineProperty(process, 'platform', { value: prevPlat, configurable: true });
      fs.existsSync = prevExists;
      fs.readFileSync = prevRead;
    }

    // Real > 5MB file crossing 4MB chunk boundary without calling fs.readFileSync
    const streamRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-fuse-'));
    try {
      const appDir = path.join(streamRoot, 'app');
      fs.mkdirSync(appDir, { recursive: true });
      const exeName = process.platform === 'darwin'
        ? path.join('Frameworks', 'Electron Framework.framework', 'Electron Framework')
        : process.platform === 'win32' ? 'Antigravity.exe' : 'antigravity';
      const exePath = path.join(appDir, exeName);
      fs.mkdirSync(path.dirname(exePath), { recursive: true });
      const chunkBoundary = 4 * 1024 * 1024 - 16;
      const bigBuf = Buffer.alloc(5 * 1024 * 1024, 0x90);
      sliceOff.copy(bigBuf, chunkBoundary);
      fs.writeFileSync(exePath, bigBuf);

      const savedRead = fs.readFileSync;
      let readFileCalls = 0;
      fs.readFileSync = (...args) => { readFileCalls++; return savedRead(...args); };
      try {
        assert.strictEqual(installer.asarIntegrityFuse(appDir), 'off', 'Large binary fuse crossing 4MB chunk boundary must resolve off');
        assert.strictEqual(readFileCalls, 0, 'Large real binary fuse scan must stream chunks instead of calling fs.readFileSync');
      } finally {
        fs.readFileSync = savedRead;
      }
    } finally {
      fs.rmSync(streamRoot, { recursive: true, force: true });
    }
  }

  // Test 21 (Track 3 Task 3): dynamic resolveArchive, EISDIR guard, full main() install/update/uninstall/corrupt-receipt/rollback
  {
    const buildAppTree = (baseDir, ver = '2.31.1') => {
      const resDir = path.join(baseDir, 'resources');
      fs.mkdirSync(resDir, { recursive: true });
      const fileMap = {
        'package.json': JSON.stringify({ productName: 'Antigravity', version: ver, main: 'dist/main.js' }),
        'dist/main.js': 'const { app } = require("electron");',
        'dist/preload.js': 'const electron_1 = require("electron"); const x = "electronNativeAPI \'agent:update-active-count\'";'
      };
      const chunks = []; let offset = 0; const files = {};
      for (const [rel, text] of Object.entries(fileMap)) {
        const parts = rel.split('/'), name = parts.pop();
        let cur = files; for (const d of parts) { cur[d] ||= { files: {} }; cur = cur[d].files; }
        const buf = Buffer.from(text, 'utf8');
        cur[name] = { size: buf.length, offset: String(offset), integrity: { algorithm: 'SHA256', hash: require('crypto').createHash('sha256').update(buf).digest('hex'), blockSize: 4194304, blocks: [require('crypto').createHash('sha256').update(buf).digest('hex')] } };
        offset += buf.length; chunks.push(buf);
      }
      const json = Buffer.from(JSON.stringify({ files }));
      const padded = Math.ceil((4 + json.length) / 4) * 4;
      const head = Buffer.alloc(4 + padded);
      head.writeUInt32LE(padded, 0); head.writeUInt32LE(json.length, 4); json.copy(head, 8);
      const size = Buffer.alloc(8); size.writeUInt32LE(4, 0); size.writeUInt32LE(head.length, 4);
      const asarPath = path.join(resDir, 'app.asar');
      fs.writeFileSync(asarPath, Buffer.concat([size, head, ...chunks]));
      const exeName = process.platform === 'darwin' ? path.join('Frameworks', 'Electron Framework.framework', 'Electron Framework') : process.platform === 'win32' ? 'Antigravity.exe' : 'antigravity';
      const exePath = path.join(baseDir, exeName);
      fs.mkdirSync(path.dirname(exePath), { recursive: true });
      fs.writeFileSync(exePath, makeFuseBuffer('00000'));
      return asarPath;
    };

    const tmpApp = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-main-cli-'));
    const savedArgv = [...process.argv], savedAsar = process.env.ANTIGRAVITY_ASAR, savedApp = process.env.ANTIGRAVITY_APP_PATH;
    const savedLog = console.log, savedWarn = console.warn;
    try {
      // 1. Existing empty directory must NOT trigger EISDIR
      const emptyDir = path.join(tmpApp, 'empty-dir');
      fs.mkdirSync(emptyDir, { recursive: true });
      process.argv = ['node', 'manage-wallpapers.cjs', 'status', emptyDir];
      const resolvedEmpty = installer.resolveArchive();
      assert.notStrictEqual(resolvedEmpty, emptyDir, 'resolveArchive must not return raw empty directory');
      assert.throws(() => installer.main(), /Antigravity was not found at/, 'main() on directory without app.asar must report not found rather than EISDIR');

      // 2. Dynamic ANTIGRAVITY_APP_PATH / ProgramFiles resolution after require()
      const pfRoot = path.join(tmpApp, 'ProgramFiles');
      const appOne = path.join(pfRoot, 'Antigravity');
      const asarPath = buildAppTree(appOne, '2.31.1');
      process.argv = ['node', 'manage-wallpapers.cjs', 'status'];
      delete process.env.ANTIGRAVITY_ASAR;
      process.env.ANTIGRAVITY_APP_PATH = appOne;
      assert.strictEqual(installer.resolveArchive(), asarPath, 'resolveArchive must resolve ANTIGRAVITY_APP_PATH app directory dynamically');
      delete process.env.ANTIGRAVITY_APP_PATH;
      process.env.ANTIGRAVITY_ASAR = asarPath;
      assert.strictEqual(installer.resolveArchive(), asarPath, 'resolveArchive must resolve ANTIGRAVITY_ASAR dynamically');
      delete process.env.ANTIGRAVITY_ASAR;

      const origPf = process.env.ProgramFiles, origLocal = process.env.LOCALAPPDATA, origPlat = process.platform;
      try {
        Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
        process.env.LOCALAPPDATA = path.join(tmpApp, 'NoLocal');
        process.env.ProgramFiles = pfRoot;
        assert.strictEqual(installer.resolveArchive(), asarPath, 'Windows resolveArchive must check %ProgramFiles% dynamically');
      } finally {
        Object.defineProperty(process, 'platform', { value: origPlat, configurable: true });
        if (origPf === undefined) delete process.env.ProgramFiles; else process.env.ProgramFiles = origPf;
        if (origLocal === undefined) delete process.env.LOCALAPPDATA; else process.env.LOCALAPPDATA = origLocal;
      }

      // 3. Full lifecycle: status -> verify -> install -> idempotent install -> app update rotation -> uninstall -> corrupt receipt
      console.log = () => {}; console.warn = () => {};
      const signedContents = path.join(tmpApp, 'Antigravity.app', 'Contents');
      const signedResources = path.join(signedContents, 'Resources');
      const signedArchive = path.join(signedResources, 'app.asar');
      fs.mkdirSync(path.join(signedContents, '_CodeSignature'), { recursive: true });
      fs.mkdirSync(signedResources);
      fs.copyFileSync(asarPath, signedArchive);
      fs.writeFileSync(path.join(signedContents, '_CodeSignature', 'CodeResources'), 'signature seal');
      try {
        Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });
        process.argv = ['node', 'manage-wallpapers.cjs', 'install', signedArchive];
        assert.throws(() => installer.main(), /unavailable for signed macOS builds/);
        assert.deepStrictEqual(fs.readdirSync(signedResources), ['app.asar']);
        assert.deepStrictEqual(fs.readFileSync(signedArchive), fs.readFileSync(asarPath));
      } finally {
        Object.defineProperty(process, 'platform', { value: origPlat, configurable: true });
      }
      const origBytes = fs.readFileSync(asarPath);
      process.argv = ['node', 'manage-wallpapers.cjs', 'status', appOne];
      installer.main();
      process.argv = ['node', 'manage-wallpapers.cjs', 'verify', appOne];
      installer.main();
      assert(Buffer.compare(fs.readFileSync(asarPath), origBytes) === 0, 'verify must not alter app.asar');

      process.argv = ['node', 'manage-wallpapers.cjs', 'install', appOne];
      installer.main();
      const backupPath = asarPath + '.ascii-wallpapers.backup';
      const receiptPath = asarPath + '.ascii-wallpapers.json';
      assert(fs.existsSync(backupPath) && Buffer.compare(fs.readFileSync(backupPath), origBytes) === 0, 'install must write exact backup');
      assert(fs.existsSync(receiptPath) && JSON.parse(fs.readFileSync(receiptPath, 'utf8')).version === '2.31.1', 'install must write version receipt');

      const patchedBytes = fs.readFileSync(asarPath);
      installer.main(); // idempotent repeat
      assert(Buffer.compare(fs.readFileSync(asarPath), patchedBytes) === 0, 'Repeated install must remain idempotent');

      // Simulated Antigravity update -> backup rotation keeps old build backup beside new one
      const updatedAsar = buildAppTree(appOne, '2.32.0');
      const v2Orig = fs.readFileSync(updatedAsar);
      installer.main();
      const oldBackups = fs.readdirSync(path.dirname(asarPath)).filter(f => f.startsWith('app.asar.ascii-wallpapers.backup.2.31.1-'));
      assert.strictEqual(oldBackups.length, 1, 'Updating app must archive previous version backup');
      assert(Buffer.compare(fs.readFileSync(backupPath), v2Orig) === 0, 'Active backup must hold 2.32.0 original bytes');

      process.argv = ['node', 'manage-wallpapers.cjs', 'uninstall', appOne];
      installer.main();
      assert(Buffer.compare(fs.readFileSync(asarPath), v2Orig) === 0, 'uninstall must restore original 2.32.0 archive');

      // Corrupt receipt must produce clean actionable error instead of raw SyntaxError
      fs.writeFileSync(receiptPath, '{bad json', 'utf8');
      process.argv = ['node', 'manage-wallpapers.cjs', 'status', appOne];
      assert.throws(() => installer.main(), /Corrupt wallpaper receipt/, 'Malformed receipt must throw actionable error');
      fs.unlinkSync(receiptPath);
      fs.unlinkSync(backupPath);
      oldBackups.forEach(f => fs.unlinkSync(path.join(path.dirname(asarPath), f)));

      // 4. Transactional rollback when swap fails (EBUSY) or receipt write fails (EACCES)
      process.argv = ['node', 'manage-wallpapers.cjs', 'install', appOne];
      installer.main(); // clean install of v2Orig
      const v3Asar = buildAppTree(appOne, '2.33.0');
      const v3Orig = fs.readFileSync(v3Asar);
      const realRename = fs.renameSync;
      fs.renameSync = (a, b) => { if (b === asarPath) { const e = new Error('busy'); e.code = 'EBUSY'; throw e; } return realRename(a, b); };
      try {
        assert.throws(() => installer.main(), /in use/);
      } finally {
        fs.renameSync = realRename;
      }
      assert(Buffer.compare(fs.readFileSync(backupPath), v2Orig) === 0, 'Failed swap must roll back previous backup cleanly');
      assert(Buffer.compare(fs.readFileSync(asarPath), v3Orig) === 0, 'Failed swap must leave archive untouched');

      const realWrite = fs.writeFileSync;
      fs.writeFileSync = (p, ...rest) => { if (String(p).startsWith(receiptPath)) { const e = new Error('denied'); e.code = 'EACCES'; throw e; } return realWrite(p, ...rest); };
      try {
        assert.throws(() => installer.main(), /Permission denied writing to/);
      } finally {
        fs.writeFileSync = realWrite;
      }
      assert(Buffer.compare(fs.readFileSync(asarPath), v3Orig) === 0, 'Failed receipt write must restore archive to pre-swap original');
      assert(Buffer.compare(fs.readFileSync(backupPath), v2Orig) === 0, 'Failed receipt write must roll back backup state');

      // Two same-millisecond receipt writes must produce distinct nonce-suffixed tmp names
      const seenReceiptTmps = [];
      const savedNow = Date.now;
      Date.now = () => 1700000000000;
      fs.writeFileSync = (p, ...rest) => {
        if (String(p).includes('.ascii-wallpapers.json.tmp.')) seenReceiptTmps.push(String(p));
        return realWrite(p, ...rest);
      };
      try {
        buildAppTree(appOne, '2.34.0');
        fs.unlinkSync(receiptPath);
        fs.unlinkSync(backupPath);
        process.argv = ['node', 'manage-wallpapers.cjs', 'install', appOne];
        installer.main();
        fs.writeFileSync(asarPath, fs.readFileSync(backupPath));
        fs.unlinkSync(receiptPath);
        fs.unlinkSync(backupPath);
        installer.main();
      } finally {
        Date.now = savedNow;
        fs.writeFileSync = realWrite;
      }
      assert.strictEqual(seenReceiptTmps.length, 2, 'Should record two receipt tmp writes');
      assert(seenReceiptTmps.every(t => /\.tmp\.\d+\.1700000000000\.[a-z0-9]+$/.test(t)), 'writeAtomic tmp file must append random nonce');
      assert.notStrictEqual(seenReceiptTmps[0], seenReceiptTmps[1], 'Same-ms writeAtomic tmp filenames must not collide');
    } finally {
      console.log = savedLog; console.warn = savedWarn;
      process.argv = savedArgv;
      if (savedAsar === undefined) delete process.env.ANTIGRAVITY_ASAR; else process.env.ANTIGRAVITY_ASAR = savedAsar;
      if (savedApp === undefined) delete process.env.ANTIGRAVITY_APP_PATH; else process.env.ANTIGRAVITY_APP_PATH = savedApp;
      fs.rmSync(tmpApp, { recursive: true, force: true });
    }
  }

  // Test 22 (Track 4): Docs accuracy, CSP hardening, and corrupt multi-block ASAR rejection
  {
    const themesExpr = asciiSource.match(/const themes=\[[\s\S]*?\];/);
    assert(themesExpr, 'themes array must exist in ascii-wallpapers.js');
    const themesList = new Function(`${themesExpr[0]} return themes;`)();
    const totalThemes = themesList.length;
    const lightThemes = themesList.filter((t) => t.light).length;
    const darkThemes = totalThemes - lightThemes;

    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    const readmeMd = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');

    assert(!/\b23\s+live\b/i.test(indexHtml), 'index.html must not contain stale 23 live theme count');
    assert(!/\b9\s+light|\b14\s+dark/i.test(indexHtml), 'index.html must not contain stale 9 light / 14 dark counts');
    assert(!/No network requests\./i.test(indexHtml), 'index.html must accurately describe local 127.0.0.1 quota polling');
    assert(indexHtml.includes(`${totalThemes}`), `index.html must document ${totalThemes} themes`);
    assert(new RegExp(`${lightThemes}\\s+light,\\s*${darkThemes}\\s+dark`).test(indexHtml), `index.html must document ${lightThemes} light, ${darkThemes} dark`);
    assert(!/\/quota\b/i.test(indexHtml), 'index.html must not document removed /quota command');
    assert(indexHtml.includes('127.0.0.1'), 'index.html must describe local 127.0.0.1 quota requests');
    const reqMatches = indexHtml.match(/Node\.js<\/a>\s*18\+/g) || [];
    assert.strictEqual(reqMatches.length, 1, 'index.html Requirements paragraph must not be duplicated');
    assert(/Linux[\s\S]*Windows[\s\S]*macOS|Linux,\s*macOS,\s*or\s*Windows/i.test(indexHtml), 'index.html must list Linux, macOS, and Windows');

    const cspMatch = indexHtml.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
    assert(cspMatch, 'index.html must include a Content-Security-Policy meta tag');
    assert(cspMatch[1].includes("script-src 'none'"), 'index.html CSP must enforce script-src none');
    assert(cspMatch[1].includes("object-src 'none'"), 'index.html CSP must enforce object-src none');
    assert(cspMatch[1].includes("base-uri 'none'"), 'index.html CSP must enforce base-uri none');
    const fontsLink = indexHtml.match(/<link[^>]*href=["']https:\/\/fonts\.googleapis\.com\/css2[^"']*["'][^>]*>/i);
    assert(fontsLink, 'index.html must contain the Google Fonts stylesheet link');
    assert(/\bcrossorigin\b/i.test(fontsLink[0]), 'Google Fonts link must include crossorigin');
    assert(/referrerpolicy=["']no-referrer["']/i.test(fontsLink[0]), 'Google Fonts link must include referrerpolicy="no-referrer"');
    assert(!/\bintegrity=/i.test(fontsLink[0]), 'Google Fonts link must not hardcode fragile SRI integrity');

    assert(readmeMd.includes(`${totalThemes}`), `README.md must state ${totalThemes} themes`);
    assert(new RegExp(`${lightThemes}\\s+light\\s+and\\s+${darkThemes}\\s+dark`).test(readmeMd), `README.md must state ${lightThemes} light and ${darkThemes} dark`);
    for (const theme of themesList) {
      assert(readmeMd.includes(theme.name), `README.md must list theme name ${theme.name}`);
    }
    assert(!/\/quota\b/i.test(readmeMd), 'README.md must not document removed /quota command');
    assert(/## Requirements[\s\S]*Linux[\s\S]*%ProgramFiles%[\s\S]*## Install/i.test(readmeMd), 'README.md Requirements must list Linux and %ProgramFiles%');
    assert(readmeMd.includes('ANTIGRAVITY_APP_PATH'), 'README.md must document ANTIGRAVITY_APP_PATH');

    // Corrupt multi-block integrity.blocks[0] (even with intact whole-file hash) must abort repack
    const corruptMultiBlock = buildSyntheticAsar({
      'package.json': { buf: JSON.stringify({ productName: 'Antigravity', version: '2.31.0', main: 'dist/main.js' }) },
      'dist/main.js': { buf: 'const electron = require("electron");' },
      'dist/preload.js': { buf: 'console.log("ok");' },
      'dist/asset.bin': { buf: Buffer.alloc(100, 0xaa), blockSize: 32, corruptBlock: true }
    });
    assert.throws(
      () => installer.repack(corruptMultiBlock, '(()=>{})()', '(()=>{})()'),
      /verification failed/i,
      'repack() must reject corrupted multi-block integrity.blocks entry'
    );
  }

  // Test 23: Outer window titlebar above .agy-shell (Antigravity 2.31+ layout)
  {
    let appWrap, outerBar, outerInner;
    const uiOuter = createUiHarness(false, {
      innerWidth: 1280,
      innerHeight: 720,
      initialPrefs: JSON.stringify({ theme: 'boats', recolor: true }),
      setup: ({ document, root, shell, topBar, sheet, makeEl }) => {
        document.documentElement.setAttribute('class', 'dark');
        root.setAttribute('class', 'dark');
        shell.remove();
        topBar.remove();
        // Tall sidebar .shrink-0 inside .agy-shell must NOT inflate topHeight
        const sideShrink = makeEl('div');
        sideShrink.setAttribute('class', 'shrink-0');
        sideShrink._rect = { left: 0, top: 36, width: 220, height: 684, right: 220, bottom: 720 };
        shell.prepend(sideShrink);
        shell._rect = { left: 0, top: 36, width: 1280, height: 684, right: 1280, bottom: 720 };
        sheet._rect = { left: 220, top: 36, width: 1060, height: 684, right: 1280, bottom: 720 };

        appWrap = makeEl('div');
        appWrap.setAttribute('class', 'app-wrap');
        outerBar = makeEl('div');
        outerBar.setAttribute('class', 'outer-titlebar');
        outerBar._rect = { left: 0, top: 0, width: 1280, height: 36, right: 1280, bottom: 36 };
        outerInner = makeEl('div');
        outerInner.setAttribute('class', 'outer-titlebar-inner');
        outerInner._rect = { left: 0, top: 0, width: 700, height: 36, right: 700, bottom: 36 };
        const menuBtn = makeEl('button');
        menuBtn.textContent = 'Antigravity';
        menuBtn._rect = { left: 12, top: 6, width: 80, height: 24, right: 92, bottom: 30 };
        outerInner.append(menuBtn);
        outerBar.append(outerInner);
        appWrap.append(outerBar, shell);
        root.append(appWrap);
      }
    });

    assert.strictEqual(outerBar.getAttribute('data-aw-topbar'), '', 'Outer titlebar above .agy-shell must receive data-aw-topbar');
    assert.strictEqual(outerInner.getAttribute('data-aw-topbar-inner'), '', 'Inner titlebar layout container must receive data-aw-topbar-inner');
    assert.strictEqual(appWrap.getAttribute('data-aw-shell-wrap'), '', 'Shell wrapper ancestor must receive data-aw-shell-wrap');
    assert.strictEqual(uiOuter.root.getAttribute('data-aw-shell-wrap'), '', '#root ancestor must receive data-aw-shell-wrap');
    assert(uiOuter.document.documentElement.classList.contains('light') && !uiOuter.document.documentElement.classList.contains('dark'), 'setMode must flip html.dark to .light for light themes');
    assert(uiOuter.root.classList.contains('light') && !uiOuter.root.classList.contains('dark'), 'setMode must flip #root.dark to .light for light themes');

    const bodyCanvas = uiOuter.document.body.children.find(c => c.id === 'agy-ascii-scene');
    assert(bodyCanvas, 'When .agy-shell sits below an outer titlebar, canvas must mount on document.body to cover y=0');
    assert.strictEqual(bodyCanvas.style.position, 'fixed', 'Full-viewport canvas on document.body must use position: fixed');
    assert.strictEqual(uiOuter.drawCalls.at(-1)?.w, 1280, 'Full-viewport canvas must render at full window.innerWidth');
    assert.strictEqual(uiOuter.drawCalls.at(-1)?.h, 720, 'Full-viewport canvas must render at full window.innerHeight');
    assert.strictEqual(uiOuter.drawCalls.at(-1)?.calm?.t, 36, 'calmBox.t must match outer titlebar height (36) and ignore tall sidebar .shrink-0');

    const sr = uiOuter.getHost().shadowRoot;
    assert.strictEqual(sr.querySelector('.panel').style.top, '42px', 'Theme picker panel must dock 6px below outer titlebar');

    const css = uiOuter.document.getElementById('agy-ascii-style').textContent;
    assert(css.includes('html[data-aw-theme]'), 'CSS must override html background while theme is active (without slow root :has())');
    assert.strictEqual(uiOuter.document.documentElement.dataset.awTheme, uiOuter.document.body.dataset.awTheme, 'documentElement must mirror data-aw-theme');
    assert(css.includes('[data-aw-topbar]') && css.includes('[data-aw-topbar-inner]') && css.includes('[data-aw-shell-wrap]'), 'CSS must style outer titlebar and transparent shell wrappers');

    // Switching to Off must remove chrome tags and restore html/root mode classes
    sr.querySelector('.reset').dispatchEvent({ type: 'click' });
    assert.strictEqual(outerBar.getAttribute('data-aw-topbar'), null, 'Off mode must remove data-aw-topbar');
    assert.strictEqual(outerInner.getAttribute('data-aw-topbar-inner'), null, 'Off mode must remove data-aw-topbar-inner');
    assert.strictEqual(appWrap.getAttribute('data-aw-shell-wrap'), null, 'Off mode must remove data-aw-shell-wrap');
    assert(uiOuter.document.documentElement.classList.contains('dark') && !uiOuter.document.documentElement.classList.contains('light'), 'Off mode must restore html.dark');
    assert(uiOuter.root.classList.contains('dark') && !uiOuter.root.classList.contains('light'), 'Off mode must restore #root.dark');

    // Re-enabling theme (including wallpaper-only !full mode) must re-apply topbar tags and CSS
    sr.querySelector('.recolor').checked = false;
    sr.querySelector('.recolor').dispatchEvent({ type: 'change' });
    sr.querySelector('[data-theme="sakura"]').dispatchEvent({ type: 'click' });
    assert.strictEqual(outerBar.getAttribute('data-aw-topbar'), '', 'Selecting theme after Off must re-apply data-aw-topbar');
    const cssNonFull = uiOuter.document.getElementById('agy-ascii-style').textContent;
    assert(cssNonFull.includes('[data-aw-topbar]') && cssNonFull.includes('html[data-aw-theme]'), 'Wallpaper-only (!full) branch must also style outer topbar');

    uiOuter.window.__agyAsciiDispose();
    assert.strictEqual(outerBar.getAttribute('data-aw-topbar'), null, 'dispose() must remove data-aw-topbar');
    assert.strictEqual(uiOuter.document.body.children.find(c => c.id === 'agy-ascii-scene'), undefined, 'dispose() must remove full-viewport canvas from document.body');
  }

  // Test 24: ChatGPT-style model intelligence slider (model-slider.js) parsing, grouping, bundling, and toggle
  {
    const sliderSource = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    const vm = require('vm');
    assert(!/\bcustomElements\.define\s*\(/.test(sliderSource), 'model-slider.js must not call customElements.define (disallowed in Electron isolated preloads)');
    assert.doesNotThrow(() => new vm.Script('const tail = 1\n' + sliderSource), 'model-slider.js must be ASI-safe and compile cleanly');

    const fakeWin = {};
    fakeWin.self = fakeWin;
    fakeWin.top = fakeWin;
    new Function('window', sliderSource)(fakeWin);
    assert(fakeWin.__agyModelSlider, 'model-slider.js must register window.__agyModelSlider');

    const { parseModelLabel, groupModelConfigs } = fakeWin.__agyModelSlider;
    assert.deepStrictEqual(parseModelLabel('Gemini 4 Neon Medium'), { baseName: 'Gemini 4 Neon', tierLabel: 'Medium', rawLabel: 'Gemini 4 Neon Medium' });
    assert.deepStrictEqual(parseModelLabel('Claude Opus 5.5 (Extra High)'), { baseName: 'Claude Opus 5.5', tierLabel: 'Extra High', rawLabel: 'Claude Opus 5.5 (Extra High)' });
    assert.deepStrictEqual(parseModelLabel('Gemini Flash'), { baseName: 'Gemini Flash', tierLabel: '', rawLabel: 'Gemini Flash' });

    const grouped = groupModelConfigs([
      { label: 'Gemini 4 Neon (Ultra)' },
      { label: 'Gemini 4 Neon (Light)' },
      { label: 'Gemini 4 Neon (Medium)' },
      { label: 'Gemini 4 Neon (High)' },
      { label: 'Gemini 4 Neon (Extra High)' },
      { label: 'Claude Opus 5.5 (High)' },
      { label: 'Claude Opus 5.5 (Low)' }
    ]);
    assert.strictEqual(grouped.length, 2, 'groupModelConfigs must group variants by base model name');
    assert.deepStrictEqual(
      grouped[0].variants.map(v => v.key),
      ['Light', 'Medium', 'High', 'Extra High', 'Ultra'],
      'groupModelConfigs must sort effort tiers from fastest to smartest'
    );
    assert.deepStrictEqual(
      grouped[1].variants.map(v => v.key),
      ['Low', 'High'],
      'groupModelConfigs must sort Low before High'
    );

    const installSh = fs.readFileSync(path.join(rootDir, 'install.sh'), 'utf8');
    const installPs1 = fs.readFileSync(path.join(rootDir, 'install.ps1'), 'utf8');
    const manageCjs = fs.readFileSync(path.join(rootDir, 'manage-wallpapers.cjs'), 'utf8');
    assert(installSh.includes('model-slider.js'), 'install.sh must download model-slider.js');
    assert(installPs1.includes('model-slider.js'), 'install.ps1 must download model-slider.js');
    assert(manageCjs.includes('model-slider.js'), 'manage-wallpapers.cjs must bundle model-slider.js into dist/preload.js');

    const uiSlider = createUiHarness(false, { initialPrefs: JSON.stringify({ theme: 'stainedglass', modelSlider: true }) });
    const sr = uiSlider.getHost().shadowRoot;
    const sliderToggle = sr.querySelector('.model-slider-pref');
    assert(sliderToggle && sliderToggle.checked === true, 'Adjust panel must expose Model slider checkbox checked by default');
    assert.strictEqual(uiSlider.window.__agyActiveTheme?.id, 'stainedglass', 'ascii-wallpapers must publish active theme palette for model-slider');
    assert.strictEqual(uiSlider.window.__agyActiveTheme?.accent, '#f0b02a', 'Active theme palette must include theme accent color');

    // Unchecking Theme app (recolor: false) must switch slider theme to host palette
    const recolorToggle = sr.querySelector('.recolor');
    recolorToggle.checked = false;
    recolorToggle.dispatchEvent({ type: 'change' });
    assert.strictEqual(uiSlider.window.__agyActiveTheme?.id, undefined, 'Disabling Theme app must switch slider theme to host palette');
    assert(uiSlider.window.__agyActiveTheme?.panel && uiSlider.window.__agyActiveTheme?.accent, 'Host fallback palette must still provide panel and accent colors');

    assert(sliderSource.includes('setThemePalette') && sliderSource.includes('window.__agyActiveTheme'), 'model-slider.js must apply full theme palettes and read initial __agyActiveTheme');
    assert(sliderSource.includes('--slider-font') && sliderSource.includes('setFontFamily'), 'model-slider.js must inherit Antigravity default font via --slider-font');
    assert(sliderSource.includes('__agyAsciiReact'), 'model-slider.js must trigger background reaction on Ultra / max effort');
    assert(!sliderSource.includes('createQuotaCircle') && !sliderSource.includes('agy-composer-quota-host') && typeof fakeWin.__agyModelSlider.setQuota === 'function', 'model-slider.js must not add its own composer quota ring (Antigravity shows its own gauge) but must keep the setQuota hook');
    assert(sliderSource.includes('extractNativeIconMarkup') && sliderSource.includes('captureIconsFromMenuItems'), 'model-slider.js must clone original Antigravity model icons from the native DOM');
    assert(sliderSource.includes('.agy-inset-shell') && sliderSource.includes('onLayoutTransition'), 'model-slider.js must track sidebar/panel layout shifts');

    // Background reaction hook must drive pulse + energy surge in drawAsciiScene
    assert.strictEqual(typeof uiSlider.window.__agyAsciiReact, 'function', 'ascii-wallpapers must expose window.__agyAsciiReact');
    assert.strictEqual(typeof uiSlider.window.__agyRefreshQuota, 'function', 'ascii-wallpapers must expose window.__agyRefreshQuota');
    assert(uiSlider.window.__agyActiveQuota && typeof uiSlider.window.__agyActiveQuota.enabled === 'boolean', 'ascii-wallpapers must publish window.__agyActiveQuota');
    uiSlider.window.__agyAsciiReact({ pulse: 1, surge: 1 });
    uiSlider.flushRaf(150);
    const reactedDraw = uiSlider.drawCalls.at(-1);
    assert(reactedDraw?.fx?.pulse > 0.9 && reactedDraw?.fx?.energy > 0.9, '__agyAsciiReact({ pulse: 1, surge: 1 }) must drive pulse and energy surge in drawAsciiScene');

    // Side panel body must have a fast frosted tint without expensive :has() or full-panel backdrop-filter
    const sliderCss = uiSlider.document.getElementById('agy-ascii-style').textContent;
    assert(
      /\[data-side-panel-body\]\{[^}]*background-color:\s*color-mix\(/.test(sliderCss) && !sliderCss.includes(':has(> [data-side-panel-body])'),
      'Side panel body must have a frosted tint without expensive :has() selectors'
    );

    const autoUpdToggle = sr.querySelector('.auto-update-pref');
    assert(autoUpdToggle && autoUpdToggle.checked === true, 'Adjust panel must expose Auto-update checkbox checked by default');
    autoUpdToggle.checked = false;
    autoUpdToggle.dispatchEvent({ type: 'change' });
    await flushMicro();
    assert.strictEqual(JSON.parse(uiSlider.store['asciiWallpaperPreferences.v1']).autoUpdate, false, 'Unchecking Auto-update must persist autoUpdate: false');

    const mainSrc = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
    const verJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'version.json'), 'utf8'));
    assert(/^\d+\.\d+\.\d+$/.test(verJson.version), 'version.json must contain a valid semver version string');
    assert(installSh.includes('version.json') && installPs1.includes('version.json'), 'installers must download version.json');
    assert(mainSrc.includes('ascii-wallpapers:update-status') && mainSrc.includes('ascii-wallpapers:apply-update') && mainSrc.includes('compareSemver'), 'wallpapers-main.js must register version.json auto-update IPC handlers');
    assert(manageCjs.includes('__AGY_WALLPAPERS_META') && manageCjs.includes('modVersion'), 'manage-wallpapers.cjs must stamp modVersion metadata for auto-updates');

    sliderToggle.checked = false;
    sliderToggle.dispatchEvent({ type: 'change' });
    await flushMicro();
    assert.strictEqual(JSON.parse(uiSlider.store['asciiWallpaperPreferences.v1']).modelSlider, false, 'Unchecking Model slider must persist modelSlider: false');
    uiSlider.window.__agyAsciiDispose();
    assert.strictEqual(uiSlider.window.__agyActiveTheme, undefined, 'dispose() must clear window.__agyActiveTheme');
    assert.strictEqual(uiSlider.window.__agyActiveQuota, undefined, 'dispose() must clear window.__agyActiveQuota');
    assert.strictEqual(uiSlider.window.__agyRefreshQuota, undefined, 'dispose() must clear window.__agyRefreshQuota');
    assert.strictEqual(uiSlider.window.__agyAsciiReact, undefined, 'dispose() must clear window.__agyAsciiReact');
  }

  // Test 25: Your background (custom image/video upload, palette extraction, Settings page, and Upload card)
  {
    assert.strictEqual(allThemes[0].id, 'clouds', 'First theme must remain clouds (default)');
    assert.strictEqual(allThemes[1].id, 'custom', 'Second theme must be Your background (custom)');
    assert.strictEqual(allThemes[1].name, 'Your background', 'Custom theme must be named Your background');
    assert.strictEqual(allThemes.length, 110, 'Total theme count must be 110');
    assert.strictEqual(allThemes.filter(t => t.light).length, 29, 'Light theme count must be 29');
    assert.strictEqual(allThemes.filter(t => !t.light).length, 81, 'Dark theme count must be 81');

    const mainSrc = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
    const sliderSrc = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    assert(
      mainSrc.includes('ascii-wallpapers:media-get') &&
      mainSrc.includes('ascii-wallpapers:media-save') &&
      mainSrc.includes('ascii-wallpapers:media-update') &&
      mainSrc.includes('ascii-wallpapers:media-clear'),
      'wallpapers-main.js must expose all 4 custom media IPC handlers'
    );
    assert(
      sliderSrc.includes("id: 'custom'") &&
      sliderSrc.includes('renderCustomBgSection') &&
      sliderSrc.includes('window.__agyCustomBg'),
      'model-slider.js must render the Your background settings page via window.__agyCustomBg'
    );

    let openedSettingsPage = null;
    const uiCustom = createUiHarness(false, { initialPrefs: JSON.stringify({ theme: 'clouds' }) });
    uiCustom.window.__agySettings = { open: (p) => { openedSettingsPage = p; } };
    assert(uiCustom.window.__agyCustomBg && typeof uiCustom.window.__agyCustomBg.upload === 'function', 'ascii-wallpapers must expose window.__agyCustomBg hook');
    assert.strictEqual(uiCustom.window.__agyCustomBg.get().hasMedia, false, 'Fresh session must have no uploaded media');

    const sr = uiCustom.getHost().shadowRoot;
    const customCard = sr.querySelector('[data-theme="custom"]');
    assert(customCard, 'Themes picker must include Your background card');
    assert.strictEqual(customCard.querySelector('.kind')?.textContent, 'Upload', 'Unpopulated Your background card must be labelled Upload');

    // Clicking Upload card when nothing is uploaded opens the Your background settings page
    customCard.dispatchEvent({ type: 'click' });
    assert.strictEqual(openedSettingsPage, 'custom', 'Clicking empty Your background card must open the custom Settings page');

    // Style & dim updates work cleanly via __agyCustomBg
    await uiCustom.window.__agyCustomBg.setMode('picture');
    assert.strictEqual(uiCustom.window.__agyCustomBg.get().mode, 'picture', 'setMode must update custom background style');
    await uiCustom.window.__agyCustomBg.setDim(40, false);
    assert.strictEqual(uiCustom.window.__agyCustomBg.get().dim, 40, 'setDim must update custom background dim percentage');

    uiCustom.window.__agyAsciiDispose();
    assert.strictEqual(uiCustom.window.__agyCustomBg, undefined, 'dispose() must clean up window.__agyCustomBg');
  }

  // Test 26: Performance Profiles (Quality / Balanced / Lite) in Settings, frame pacing, DPR scaling, and Lite CSS
  {
    const sliderSrc = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    assert(sliderSrc.includes("perfProfile: 'balanced'"), 'powerDefaults must default perfProfile to balanced');
    assert(sliderSrc.includes("k: 'p.perfProfile'"), 'Settings SET_PAGES must include Performance profile control');
    assert(sliderSrc.includes("['quality', 'Quality']") && sliderSrc.includes("['balanced', 'Balanced']") && sliderSrc.includes("['lite', 'Lite']"), 'Performance profile must offer Quality, Balanced, and Lite options');
    assert(sliderSrc.includes('data-agy-perf="lite"'), 'extrasStyle must disable backdrop-filter and text-shadow in Lite profile');
    assert(asciiSource.includes("window.__agyPerfProfile==='lite'?1:1.5"), 'ascii-wallpapers.js resize() must cap DPR to 1 in Lite profile');
    assert(asciiSource.includes('window.__agyApplyPerfProfile'), 'ascii-wallpapers.js must expose live __agyApplyPerfProfile hook');
  }

  // Test 27: Favorite star button on theme cards & header + Favorites filter tab
  {
    const uiFav = createUiHarness(false, { initialPrefs: JSON.stringify({ theme: 'clouds' }) });
    const sr = uiFav.getHost().shadowRoot;
    const favFilter = sr.querySelector('.filter[data-filter="favorites"]');
    assert(favFilter, 'Themes sidebar must include a Favorites filter tab');

    const nowFav = sr.querySelector('.now-fav');
    assert(nowFav, 'Themes sidebar header must include a favorite star button for the active theme');
    assert.strictEqual(nowFav.getAttribute('aria-pressed'), 'false', 'Active theme must start unfavorited');

    // Toggle favorite on active theme ('clouds') via header star button
    nowFav.dispatchEvent({ type: 'click' });
    assert.strictEqual(nowFav.getAttribute('aria-pressed'), 'true', 'Clicking header star must favorite active theme');
    assert(uiFav.window.__agyWallpaperPrefs.get().favorites.includes('clouds'), 'favorites pref must include clouds');

    // Toggle favorite on another card ('sakura') via card star button (must not switch theme)
    const sakuraFav = sr.querySelector('.fav[data-fav="sakura"]');
    assert(sakuraFav, 'Each theme card must have a favorite star button');
    sakuraFav.dispatchEvent({ type: 'click', stopPropagation() {}, preventDefault() {} });
    assert.strictEqual(sakuraFav.getAttribute('aria-pressed'), 'true', 'Clicking card star must mark sakura as favorite');
    assert.strictEqual(uiFav.window.__agyWallpaperPrefs.get().theme, 'clouds', 'Clicking card star must not switch active theme');

    // Switch to Favorites filter tab: only favorited cards should be visible (and auto-expanded)
    const filtersEl = sr.querySelector('.filters');
    filtersEl.dispatchEvent({ type: 'click', target: favFilter });
    assert.strictEqual(sr.querySelector('[data-theme="clouds"]').hidden, false, 'Favorited clouds card must be visible under Favorites filter');
    assert.strictEqual(sr.querySelector('[data-theme="sakura"]').hidden, false, 'Favorited sakura card must be visible under Favorites filter');
    assert.strictEqual(sr.querySelector('[data-theme="aurora"]').hidden, true, 'Non-favorited card must be hidden under Favorites filter');

    // Unfavorite clouds via card star button: should disappear from Favorites filter
    sr.querySelector('.fav[data-fav="clouds"]').dispatchEvent({ type: 'click', stopPropagation() {}, preventDefault() {} });
    assert.strictEqual(sr.querySelector('[data-theme="clouds"]').hidden, true, 'Unfavorited clouds card must hide under Favorites filter');
    assert.deepStrictEqual(uiFav.window.__agyWallpaperPrefs.get().favorites, ['sakura'], 'favorites pref must persist remaining favorites');

    uiFav.window.__agyAsciiDispose();
  }

  // Test 28: Issue #18 regression — "Extra High" / "XHigh" matching (glued React spans, descriptions, aliases, never clicking submenu trigger)
  {
    const sliderSrc = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    const segMatch = sliderSrc.match(/function getTextSegments\([\s\S]*?\r?\n    \}/);
    const ctmMatch = sliderSrc.match(/function countTierMentions\([\s\S]*?\r?\n    \}/);
    const mtiMatch = sliderSrc.match(/function matchTierOnlyItem\([\s\S]*?\r?\n    \}/);
    const modelReMatch = sliderSrc.match(/const MODEL_NAME_RE = [^;]+;/);
    assert(segMatch && ctmMatch && mtiMatch && modelReMatch, 'getTextSegments, countTierMentions and matchTierOnlyItem must exist in model-slider.js');
    const { getTextSegments, countTierMentions, matchTierOnlyItem } = new Function(
      modelReMatch[0] + '\n' + segMatch[0] + '\n' + ctmMatch[0] + '\n' + mtiMatch[0] + '\nreturn { getTextSegments, countTierMentions, matchTierOnlyItem };'
    )();
    assert.strictEqual(countTierMentions('extra high'), 1, '"extra high" must count as 1 tier mention');
    assert.strictEqual(countTierMentions('extra high deepest reasoning'), 1, '"extra high" with description must count as 1 tier mention');
    assert.strictEqual(countTierMentions('gemini 4 neon extra high'), 1, '"gemini 4 neon extra high" must count as 1 tier mention');
    assert(countTierMentions('light medium high extra high') >= 4, 'container listing multiple tiers must still be rejected');

    // Glued React spans: <div><span>Extra High</span><span>New</span></div> must split into separate segments
    const gluedEl = {
      nodeType: 1, tagName: 'DIV', textContent: 'Extra HighNew',
      childNodes: [
        { nodeType: 1, tagName: 'SPAN', childNodes: [{ nodeType: 3, nodeValue: 'Extra High' }] },
        { nodeType: 1, tagName: 'SPAN', childNodes: [{ nodeType: 3, nodeValue: 'New' }] }
      ]
    };
    assert.deepStrictEqual(getTextSegments(gluedEl), ['Extra High', 'New'], 'getTextSegments must split adjacent React spans');

    const baseRow = { getAttribute: (a) => (a === 'aria-haspopup' ? 'menu' : null), contains: () => false };
    const extraHighItem = { getAttribute: () => null, contains: () => false };
    const highItem = { getAttribute: () => null, contains: () => false };
    const items = [
      { el: baseRow, text: 'Gemini 4 Neon High', segments: ['Gemini 4 Neon', 'High'] },
      { el: highItem, text: 'High Smarter', segments: ['High', 'Smarter'] },
      { el: extraHighItem, text: 'Extra High New More thorough than High', segments: ['Extra High', 'New', 'More thorough than High'] }
    ];
    assert.strictEqual(matchTierOnlyItem(items, 'Extra High', baseRow)?.el, extraHighItem, 'matchTierOnlyItem must match Extra High even when description mentions High or has New badge');
    assert.strictEqual(matchTierOnlyItem(items, 'XHigh', baseRow)?.el, extraHighItem, 'matchTierOnlyItem must map XHigh alias to Extra High');
    assert.strictEqual(matchTierOnlyItem(items, 'High', baseRow)?.el, highItem, 'matchTierOnlyItem for High must pick High and never Extra High');

    // Fallback to "Max" when submenu labels the top tier as Max instead of Extra High
    const maxItem = { getAttribute: () => null, contains: () => false };
    assert.strictEqual(
      matchTierOnlyItem([{ el: highItem, text: 'High', segments: ['High'] }, { el: maxItem, text: 'Max Deepest', segments: ['Max', 'Deepest'] }], 'Extra High', baseRow)?.el,
      maxItem,
      'matchTierOnlyItem must fall back to Max when no Extra High item exists'
    );
    assert(
      sliderSrc.includes('else if (isSubTrigger)') && sliderSrc.includes('Never click a submenu trigger row as fallback'),
      'waitForSubmenuTier must never click a submenu trigger row as fallback (which resets effort to Medium)'
    );
  }

  // Test 29: Optional auto-reinstall detector on Antigravity updates (opt-in, off by default)
  {
    const vm = require('vm');
    assert.strictEqual(typeof installer.installWatcher, 'function', 'manage-wallpapers.cjs must export installWatcher');
    assert.strictEqual(typeof installer.uninstallWatcher, 'function', 'manage-wallpapers.cjs must export uninstallWatcher');
    assert.strictEqual(typeof installer.buildWatchScript, 'function', 'manage-wallpapers.cjs must export buildWatchScript');
    const watchSrc = installer.buildWatchScript();
    new vm.Script(watchSrc, { filename: 'watch-reinstall.cjs' });
    assert(watchSrc.includes('.ascii-wallpapers.json') && watchSrc.includes("execFileSync(process.execPath,[mgr,'install',archive]"), 'watch-reinstall.cjs must compare receipt hash and invoke manage-wallpapers.cjs install');

    const mainSrc = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
    const sliderSrc = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    const mgrSrc = fs.readFileSync(path.join(rootDir, 'manage-wallpapers.cjs'), 'utf8');
    assert(mainSrc.includes('ascii-wallpapers:watcher-status') && mainSrc.includes('ascii-wallpapers:watcher-set'), 'wallpapers-main.js must expose watcher-status and watcher-set IPC handlers');
    assert(sliderSrc.includes("k: 'w.autoReinstall'"), 'Settings Updates page must expose opt-in Auto-reinstall toggle');
    assert(asciiSource.includes('autoReinstall=false'), 'autoReinstall must default to false (opt-in only)');
    assert(mgrSrc.includes('uninstallWatcher();'), 'restore/uninstall must remove the auto-reinstall watcher');
    // Regression: under ELECTRON_RUN_AS_NODE, Electron's fs treats app.asar as a directory unless noAsar is set.
    assert(/if\(process\.versions&&process\.versions\.electron\)process\.noAsar=true;/.test(mgrSrc.slice(0, 400)), 'manage-wallpapers.cjs must set process.noAsar at the top when run inside Electron');
    assert(watchSrc.includes('process.noAsar=true'), 'watch-reinstall.cjs must set process.noAsar when run inside Electron');
  }

  // Test 30: install.ps1 clears sticky ASCII_WALLPAPERS_ACTION and does not swallow node output
  {
    const ps1Src = fs.readFileSync(path.join(rootDir, 'install.ps1'), 'utf8');
    assert(ps1Src.includes('Remove-Item Env:ASCII_WALLPAPERS_ACTION'), 'install.ps1 must clear ASCII_WALLPAPERS_ACTION after reading it');
    assert(ps1Src.includes('& $nodeExe @nodeArgs | Out-Host'), 'install.ps1 must pipe node output to Out-Host so Invoke-WallpaperInstaller does not swallow it');
  }

  // Test 31: every button in Antigravity's pane toolbar (e.g. "Open IDE") belongs to the native cluster, so Themes never covers it.
  {
    const titlebar = (sidePanelOpen) => createUiHarness(false, {
      innerWidth: 1668,
      setup: ({ document, makeEl }) => {
        const add = (parent, tag, testid, left, width, top = 11, height = 28) => {
          const el = makeEl(tag);
          el.setAttribute('data-testid', testid);
          el._rect = { left, top, width, height, right: left + width, bottom: top + height };
          parent.append(el);
          return el;
        };
        const x = sidePanelOpen ? 1039 : 1427;
        const tools = add(document.body, 'div', 'pane-titlebar-toolbar', x, sidePanelOpen ? 113 : 241);
        add(tools, 'button', 'titlebar-more-actions', x, 28);
        add(tools, 'button', 'open-editor-empty', x + 32, 73);
        if (sidePanelOpen) {
          add(document.body, 'div', 'side-panel-drag-spacer', 1159, 337, 4, 41);
          add(document.body, 'button', 'toggle-maximize-pane', 1504, 28);
        }
        add(document.body, 'button', 'toggle-aux-sidebar', 1536, 28);
        add(document.body, 'div', 'window-controls-reserve', 1564, 104, 0, 46);
      }
    });
    const right = ui => ui.getHost().shadowRoot.querySelector('.trigger').style.right;
    const closed = titlebar(false);
    await flushMicro();
    assert.strictEqual(right(closed), (1668 - 1427 + 6) + 'px', 'Themes must sit left of the Open IDE cluster when the side panel is closed');
    closed.window.__agyAsciiDispose();
    const opened = titlebar(true);
    await flushMicro();
    assert.strictEqual(right(opened), (1668 - 1504 + 6) + 'px', 'A toolbar left of the side panel header must not move Themes');
    opened.window.__agyAsciiDispose();
  }

  // Test 32: Antigravity 2.42.0 built-in browser [data-browser-hole] cutout clears html, side panel, and canvas clipPath
  {
    let holeEl = null, sidePanel = null;
    const uiHole = createUiHarness(false, {
      innerWidth: 1280,
      innerHeight: 720,
      setup: ({ document, makeEl }) => {
        sidePanel = makeEl('div');
        sidePanel.setAttribute('data-side-panel-body', '');
        holeEl = makeEl('div');
        holeEl.setAttribute('data-browser-hole', 'true');
        holeEl._rect = { left: 700, top: 80, width: 560, height: 620, right: 1260, bottom: 700 };
        sidePanel.append(holeEl);
        document.body.append(sidePanel);
      }
    });
    await flushMicro();
    assert.strictEqual(uiHole.document.documentElement.dataset.awBrowserHole, '1', 'Active [data-browser-hole] must set data-aw-browser-hole on documentElement');
    assert.strictEqual(sidePanel.getAttribute('data-aw-has-hole'), '', 'Containing [data-side-panel-body] must receive data-aw-has-hole');
    const holeCanvas = uiHole.document.body.querySelector('#agy-ascii-scene') || uiHole.shell.querySelector('#agy-ascii-scene');
    assert(holeCanvas, 'Wallpaper canvas must exist');
    assert(
      holeCanvas.style.clipPath.includes('polygon(evenodd,') &&
      holeCanvas.style.clipPath.includes('700px 80px') &&
      holeCanvas.style.clipPath.includes('1260px 700px'),
      `Canvas clipPath must punch out [data-browser-hole] bounds (got: ${holeCanvas.style.clipPath})`
    );
    const cssHole = uiHole.document.getElementById('agy-ascii-style').textContent;
    assert(cssHole.includes('html[data-aw-theme][data-aw-browser-hole]'), 'CSS must make html transparent while [data-browser-hole] is active');
    assert(cssHole.includes('[data-side-panel-body][data-aw-has-hole]'), 'CSS must make side panel transparent while [data-browser-hole] is active');

    holeEl.setAttribute('data-browser-hole', 'false');
    uiHole.triggerResize();
    uiHole.flushRaf(150);
    await flushMicro();
    assert.strictEqual(uiHole.document.documentElement.dataset.awBrowserHole, undefined, 'Inactive [data-browser-hole="false"] must clear data-aw-browser-hole');
    assert.strictEqual(sidePanel.getAttribute('data-aw-has-hole'), null, 'Inactive hole must remove data-aw-has-hole from side panel');
    assert.strictEqual(holeCanvas.style.clipPath, '', 'Inactive hole must clear canvas clipPath');
    uiHole.window.__agyAsciiDispose();
  }

  // Test 33: Antigravity 2.42.0 Acrylic Glass 3-layer WCV transparency guard
  {
    const mainSrc = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
    assert(
      mainSrc.includes('function guardSurfaceBg(') &&
      mainSrc.includes('function enforceAcrylicTransparency(') &&
      mainSrc.includes('function restoreSurfaceBg('),
      'wallpapers-main.js must define guardSurfaceBg, enforceAcrylicTransparency, and restoreSurfaceBg'
    );

    const acrylicHandlers = new Map();
    let winBg = '#131313', hubBg = '#131313';
    const hubView = {
      webContents: { isDestroyed: () => false, getURL: () => 'http://127.0.0.1:43210/' },
      setBackgroundColor(c) { hubBg = c; },
      children: []
    };
    const fakeWin = {
      isDestroyed: () => false,
      isFocused: () => true,
      on() {},
      setBackgroundColor(c) { winBg = c; },
      setBackgroundMaterial() {},
      getNativeWindowHandle: () => Buffer.alloc(8),
      contentView: { children: [hubView] }
    };
    const fakeElectron = {
      app: { getPath: () => os.tmpdir(), on() {}, whenReady: () => Promise.resolve() },
      ipcMain: { handle(name, fn) { acrylicHandlers.set(name, fn); } },
      BrowserWindow: { fromWebContents: () => fakeWin, getAllWindows: () => [fakeWin] },
      BaseWindow: { fromWebContents: () => fakeWin, getAllWindows: () => [fakeWin] }
    };
    const mockReq = (id) => {
      if (id === 'electron') return fakeElectron;
      if (id === 'child_process') return { spawn: () => ({ on() {}, stdout: { on() {} } }), execFile: (_a, _b, _c, cb) => cb?.(), execFileSync: () => {} };
      return require(id);
    };
    new Function('require', mainSrc)(mockReq);
    const acrylicFn = acrylicHandlers.get('agy-window:acrylic');
    assert.strictEqual(typeof acrylicFn, 'function', 'agy-window:acrylic handler must be registered');

    acrylicFn({ sender: hubView.webContents }, true);
    assert.strictEqual(winBg, '#00000000', 'Enabling Acrylic must make BaseWindow transparent');
    assert.strictEqual(hubBg, '#00000000', 'Enabling Acrylic must make hubView transparent');

    // Simulate Antigravity 2.42.0 wcv:set-theme-color and setHubSurfaceTransparent(win, false)
    fakeWin.setBackgroundColor('#131313');
    hubView.setBackgroundColor('#131313');
    assert.strictEqual(winBg, '#00000000', 'BaseWindow must stay transparent while Acrylic is enabled');
    assert.strictEqual(hubBg, '#00000000', 'hubView must stay transparent while Acrylic is enabled');

    acrylicFn({ sender: hubView.webContents }, false);
    assert.strictEqual(winBg, '#131313', 'Disabling Acrylic must restore BaseWindow opaque background');
    assert.strictEqual(hubBg, '#131313', 'Disabling Acrylic must restore hubView opaque background');
  }

  // Test 34: Manual "Check for updates" button in Themes sidebar and Settings -> Updates
  {
    const mainSrc = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
    const sliderSrc = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    assert(mainSrc.includes("state:force?'error':'idle'"), 'wallpapers-main.js must return state: "error" when a manual update check fails');
    assert(
      sliderSrc.includes("intro: 'updates'") &&
      sliderSrc.includes('function renderUpdatesSection(') &&
      sliderSrc.includes('Check for updates') &&
      sliderSrc.includes('window.__agyWallpaperUpdates'),
      'model-slider.js must render the Check for updates section in Settings -> Updates'
    );

    let checkCalls = 0, applyCalls = 0, nextCheckResult = { state: 'up-to-date', version: '1.3.3', notes: '', currentVersion: '1.3.3' };
    const uiUpd = createUiHarness(false, {
      useElectron: true,
      ipcInvoke: (ch) => {
        if (ch === 'ascii-wallpapers:update-status') return Promise.resolve({ state: 'idle', version: '', notes: '', currentVersion: '1.3.3' });
        if (ch === 'ascii-wallpapers:check-update') { checkCalls++; return Promise.resolve(nextCheckResult); }
        if (ch === 'ascii-wallpapers:apply-update') { applyCalls++; return Promise.resolve(true); }
        return Promise.resolve({});
      }
    });
    await flushMicro();
    const sr = uiUpd.getHost().shadowRoot;
    const chkBtn = sr.querySelector('.update-check');
    const bar = sr.querySelector('.update-bar');
    const barText = bar.querySelector('span');
    const barBtn = bar.querySelector('.update-btn');
    assert(chkBtn && !chkBtn.hidden, 'Themes sidebar must show the Check for updates button when native IPC is available');
    assert(uiUpd.window.__agyWallpaperUpdates && uiUpd.window.__agyWallpaperUpdates.available(), 'ascii-wallpapers must expose window.__agyWallpaperUpdates');

    // 1. Manual check returning up-to-date
    chkBtn.dispatchEvent({ type: 'click' });
    await flushMicro();
    assert.strictEqual(checkCalls, 1, 'Clicking .update-check must invoke ascii-wallpapers:check-update');
    assert.strictEqual(bar.hidden, false, 'Manual up-to-date check must show feedback in .update-bar');
    assert(barText.textContent.includes('Up to date') && barText.textContent.includes('1.3.3'), `Expected up-to-date notice, got: ${barText.textContent}`);
    assert.strictEqual(barBtn.hidden, true, 'Update & Restart button must stay hidden when already up to date');

    // 2. Manual check returning ready update
    nextCheckResult = { state: 'ready', version: '1.4.0', notes: 'New themes', currentVersion: '1.3.3' };
    const events = [];
    const unsub = uiUpd.window.__agyWallpaperUpdates.subscribe((s) => events.push(s.state));
    chkBtn.dispatchEvent({ type: 'click' });
    await flushMicro();
    assert.strictEqual(checkCalls, 2);
    assert.strictEqual(bar.hidden, false);
    assert(barText.textContent.includes('v1.4.0 ready'), `Expected ready notice, got: ${barText.textContent}`);
    assert.strictEqual(barBtn.hidden, false, 'Update & Restart button must be shown when an update is ready');
    assert(events.includes('checking') && events.includes('ready'), 'Subscribers must receive checking and ready transitions');
    unsub();

    // 3. Apply update calls IPC
    barBtn.dispatchEvent({ type: 'click' });
    await flushMicro();
    assert.strictEqual(applyCalls, 1, 'Clicking Update & Restart must invoke ascii-wallpapers:apply-update');

    uiUpd.window.__agyAsciiDispose();
    assert.strictEqual(uiUpd.window.__agyWallpaperUpdates, undefined, 'dispose() must clean up window.__agyWallpaperUpdates');
  }

  // Test 35: Minimalist floating conversation switcher replaces the radial arc SVG with smooth gliding highlight & sort pill
  {
    const sliderSrc = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    assert(!sliderSrc.includes('svg.dial') && !sliderSrc.includes('rdArcPath'), 'Old radial arc SVG must be removed');
    assert(
      sliderSrc.includes("class=\"hl\"") &&
      sliderSrc.includes("class=\"srt-pill\"") &&
      sliderSrc.includes('function rdMoveSortPill(') &&
      sliderSrc.includes('function rdUpdateMasks(') &&
      sliderSrc.includes('translate3d(-14px,0,0) scale(.965)'),
      'Minimalist conversation switcher must include gliding highlight pill, animated sort pill, scroll edge masks, and smooth slide-in transform'
    );
  }

  // Test 36: Extras settings (power tools, clean start, welcome seen) persist in userData via IPC across port changes
  {
    const mainSource = fs.readFileSync(path.join(rootDir, 'wallpapers-main.js'), 'utf8');
    const sliderSrc = fs.readFileSync(path.join(rootDir, 'model-slider.js'), 'utf8');
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-extras-'));
    try {
      const handlers = {};
      const mockElectron = {
        app: { getPath: () => tmpRoot },
        ipcMain: { handle: (ch, fn) => { handlers[ch] = fn; } }
      };
      const fakeReq = id => (id === 'electron' ? mockElectron : id === 'fs' ? fs : id === 'path' ? path : require(id));
      new Function('require', mainSource)(fakeReq);

      const getFn = handlers['ascii-wallpapers:get'];
      const saveFn = handlers['ascii-wallpapers:save'];
      const extrasFn = handlers['ascii-wallpapers:extras-save'];
      assert(typeof extrasFn === 'function', 'ascii-wallpapers:extras-save handler must be registered');

      const httpFrame = { url: 'http://127.0.0.1:54321/', parent: null };
      const okEv = { senderFrame: httpFrame, sender: { mainFrame: httpFrame, getType: () => 'window' } };
      const badEv = { senderFrame: { url: 'https://evil.example/', parent: null }, sender: { mainFrame: httpFrame, getType: () => 'window' } };

      assert.throws(() => extrasFn(badEv, { 'agyCleanStart.enabled.v1': '0' }), /Unsupported wallpaper origin/);
      assert.throws(() => extrasFn(okEv, {}), /Invalid wallpaper extras/);
      assert.throws(() => extrasFn(okEv, { unknownKey: '1' }), /Invalid wallpaper extras/);
      assert.throws(() => extrasFn(okEv, { 'agyCleanStart.enabled.v1': 'yes' }), /Invalid wallpaper extras/);
      assert.throws(() => extrasFn(okEv, { 'agyPowerTools.v1': JSON.stringify({ chatWidth: 'huge' }) }), /Invalid wallpaper extras/);
      assert.throws(() => extrasFn(okEv, { 'agyPowerTools.v1': JSON.stringify({ fontScale: 200 }) }), /Invalid wallpaper extras/);
      assert.throws(() => extrasFn(okEv, { 'agyPowerTools.v1': JSON.stringify({ acrylicColor: 'red' }) }), /Invalid wallpaper extras/);

      saveFn(okEv, {
        'asciiWallpaperPreferences.v1': JSON.stringify({ theme: 'jelly', intensity: 90, paused: false })
      });
      extrasFn(okEv, {
        'agyPowerTools.v1': JSON.stringify({
          chatWidth: 'wide',
          bgMask: 'always',
          perfProfile: 'lite',
          fontScale: 115,
          eqGain: 160,
          eqHoldSec: 5,
          hoverDrawer: false,
          dialSort: 'az',
          hideLogo: true,
          acrylicColor: '#4dc4ff'
        }),
        'agyCleanStart.enabled.v1': '0',
        'agyWelcomeSeen.v3': '1'
      });

      // Saving wallpaper prefs again must NOT wipe extras
      saveFn(okEv, {
        'asciiWallpaperPreferences.v1': JSON.stringify({ theme: 'aurora', intensity: 85, paused: true })
      });

      // Saving one extra key must NOT wipe others or wallpaper prefs
      extrasFn(okEv, { 'agyCleanStart.enabled.v1': '1' });

      const disk = getFn(okEv);
      assert.strictEqual(JSON.parse(disk['asciiWallpaperPreferences.v1']).theme, 'aurora');
      assert.strictEqual(disk['agyCleanStart.enabled.v1'], '1');
      assert.strictEqual(disk['agyWelcomeSeen.v3'], '1');
      const savedP = JSON.parse(disk['agyPowerTools.v1']);
      assert.strictEqual(savedP.chatWidth, 'wide');
      assert.strictEqual(savedP.perfProfile, 'lite');
      assert.strictEqual(savedP.fontScale, 115);
      assert.strictEqual(savedP.hoverDrawer, false);
      assert.strictEqual(savedP.dialSort, 'az');
      assert.strictEqual(savedP.hideLogo, true);
      assert.strictEqual(savedP.acrylicColor, '#4dc4ff');
      assert.deepStrictEqual(fs.readdirSync(tmpRoot), ['ascii-wallpapers-preferences.json'], 'No temp files left behind');

      // model-slider.js must hydrate from IPC and persist changes via IPC even when localStorage is empty
      assert(
        sliderSrc.includes("ascii-wallpapers:extras-save") &&
        sliderSrc.includes("ipc.invoke('ascii-wallpapers:get')") &&
        sliderSrc.includes('window.__agyCleanStart?.hydrate?.('),
        'model-slider.js must hydrate and persist extras via Electron IPC'
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  }

  console.log('Tests passed.');
}

runTrack2AsyncTests().catch(err => { console.error(err); process.exit(1); });
