/* Usage: node manage-grok-wallpapers.cjs install|verify|status|restore|uninstall [app-or-asar-path] [--force-fuse] [--disable-fuse] */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm'), os = require('os');

const isFile = p => { try { return fs.existsSync(p) && fs.statSync(p).isFile(); } catch { return false; } };
const appDirOf = arch => path.dirname(path.dirname(arch || ''));
const MARKER = '// BEGIN GROK ASCII WALLPAPERS';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

function resolveArchive(customArg) {
  const custom = customArg || process.argv[3] || process.env.GROK_ASAR || process.env.GROK_APP_PATH;
  if (custom && !custom.startsWith('--')) {
    const p = path.resolve(custom);
    if (isFile(p)) return p;
    const nested = [path.join(p, 'Contents', 'Resources', 'app.asar'), path.join(p, 'resources', 'app.asar'), path.join(p, 'app.asar')].find(isFile);
    if (nested) return nested;
    try { if (fs.existsSync(p) && fs.statSync(p).isDirectory()) return path.join(p, 'app.asar'); } catch {}
    return p;
  }
  const candidates = [];
  if (process.env.LOCALAPPDATA) candidates.push(path.join(process.env.LOCALAPPDATA, 'Programs', 'Grok Bot', 'resources', 'app.asar'));
  if (process.env.ProgramFiles) candidates.push(path.join(process.env.ProgramFiles, 'Grok Bot', 'resources', 'app.asar'));
  if (process.env['ProgramFiles(x86)']) candidates.push(path.join(process.env['ProgramFiles(x86)'], 'Grok Bot', 'resources', 'app.asar'));
  candidates.push(path.join('D:', 'Wafig', 'Grok', 'Grok Bot', 'resources', 'app.asar'));
  candidates.push(path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Grok Bot', 'resources', 'app.asar'));
  return candidates.find(fs.existsSync) || candidates[0] || '';
}

function parse(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 16 || bytes.readUInt32LE(0) !== 4) throw Error('Unexpected ASAR format');
  const dataStart = 8 + bytes.readUInt32LE(4), headerLen = bytes.readUInt32LE(12);
  if (dataStart < 16 || dataStart > bytes.length || 16 + headerLen > dataStart) throw Error('Unexpected ASAR format');
  const header = JSON.parse(bytes.subarray(16, 16 + headerLen).toString('utf8'));
  return { header, dataStart };
}
function entries(header) {
  const map = new Map();
  (function walk(tree, prefix) {
    for (const [name, item] of Object.entries(tree.files || {})) {
      const p = prefix ? prefix + '/' + name : name;
      if (item.files) walk(item, p); else map.set(p, item);
    }
  })(header, '');
  return map;
}
function packedText(bytes, p) {
  const { header, dataStart } = parse(bytes), item = entries(header).get(p);
  if (!item || item.unpacked || item.link) return null;
  const off = Number(item.offset), size = Number(item.size);
  if (!Number.isFinite(off) || !Number.isFinite(size) || off < 0 || size < 0 || dataStart + off + size > bytes.length) throw Error('Unexpected ASAR format');
  return bytes.subarray(dataStart + off, dataStart + off + size).toString('utf8');
}

// Electron fuses live after a fixed sentinel in the executable. Fuse 4 is EnableEmbeddedAsarIntegrityValidation.
const FUSE_SENTINEL = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
function findFuse(bytes) {
  let pos = bytes.indexOf(FUSE_SENTINEL);
  if (pos < 0) return null;
  const w = pos + FUSE_SENTINEL.length;
  if (bytes[w] !== 1) return null;
  const len = bytes[w + 1];
  if (len <= 4 || w + 2 + len > bytes.length) return null;
  return { wireStart: w + 2, len, wire: bytes.subarray(w + 2, w + 2 + len).toString('latin1') };
}
function fuseRecord(bytes) {
  const rec = findFuse(bytes);
  if (!rec) return { state: 'unknown', rec: null };
  return { state: rec.wire[4] === '1' ? 'on' : rec.wire[4] === '0' ? 'off' : 'unknown', rec };
}
function exePath(appDir) {
  return path.join(appDir, 'Grok Bot.exe');
}
function integrityFuse(appDir) {
  const exe = exePath(appDir);
  if (!fs.existsSync(exe)) return { state: 'unknown', exe };
  try {
    const bytes = fs.readFileSync(exe);
    const f = fuseRecord(bytes);
    return { state: f.state, exe, wire: f.rec?.wire };
  } catch { return { state: 'unknown', exe }; }
}

function compiles(source, name) {
  try { new vm.Script('(function (exports, require, module, __filename, __dirname) {' + source + '\n})', { filename: name }); return true; } catch { return false; }
}

const PRELOAD = 'dist/electron-preload/preload.cjs';
const MAIN = 'dist/electron-main/main.cjs';
const withPatch = (source, patch) => source + '\n\n' + MARKER + '\n;\n' + patch;

function inspect(original, patches, targetDir) {
  const errors = [], warnings = [];
  let pkg = {};
  try { pkg = JSON.parse(packedText(original, 'package.json') || '{}'); } catch {}
  const preload = packedText(original, PRELOAD);
  const main = packedText(original, MAIN);
  if (pkg.productName !== 'Grok Bot') errors.push('package.json does not describe Grok Bot');
  if (pkg.main !== MAIN) errors.push('the app entry point is no longer ' + MAIN);
  if (preload === null) errors.push(PRELOAD + ' is missing or not packed in the archive');
  if (main === null) errors.push(MAIN + ' is missing or not packed in the archive');
  if (preload?.includes(MARKER) || main?.includes(MARKER)) errors.push('this archive already contains wallpapers but has no matching backup; reinstall Grok Bot to get a clean copy');
  if (preload !== null && /\b__grokAsciiInstalled\b/.test(preload)) errors.push('the preload already declares the wallpaper adapter');
  if (preload !== null && !compiles(withPatch(preload, patches[PRELOAD]), PRELOAD)) errors.push('the patched preload would not compile');
  if (main !== null && patches[MAIN] && !compiles(withPatch(main, patches[MAIN]), MAIN)) errors.push('the patched main entry would not compile');
  if (preload !== null && !preload.includes('require("electron")')) warnings.push('preload does not require electron; the plugin will still run');
  const fuse = integrityFuse(targetDir);
  if (fuse.state === 'on') errors.push('Electron ASAR integrity validation is enabled for this build (fuse 4 is on)');
  if (fuse.state === 'unknown') warnings.push('could not read Electron fuses from ' + fuse.exe);
  return { version: pkg.version || 'unknown', errors, warnings, fuse: fuse.state };
}

function repack(original, patches) {
  const { header, dataStart } = parse(original);
  const chunks = []; let offset = 0;
  function walk(tree, prefix = '') {
    for (const [name, item] of Object.entries(tree.files || {})) {
      const p = prefix ? prefix + '/' + name : name;
      if (item.files) { walk(item, p); continue; }
      if (item.unpacked || item.link) continue;
      const off = Number(item.offset), sz = Number(item.size);
      if (!Number.isFinite(off) || !Number.isFinite(sz) || off < 0 || sz < 0 || dataStart + off + sz > original.length) throw Error('Unexpected ASAR format');
      let content = original.subarray(dataStart + off, dataStart + off + sz);
      if (patches[p]) {
        content = Buffer.concat([content, Buffer.from('\n\n' + MARKER + '\n;\n'), Buffer.from(patches[p])]);
        const blockSize = item.integrity?.blockSize || 4194304, blocks = [];
        for (let i = 0; i < content.length; i += blockSize) blocks.push(sha(content.subarray(i, i + blockSize)));
        item.integrity = { algorithm: 'SHA256', hash: sha(content), blockSize, blocks };
      }
      item.offset = String(offset); item.size = content.length; offset += content.length; chunks.push(content);
    }
  }
  walk(header);
  const json = Buffer.from(JSON.stringify(header));
  const padded = Math.ceil((4 + json.length) / 4) * 4;
  const head = Buffer.alloc(4 + padded);
  head.writeUInt32LE(padded, 0); head.writeUInt32LE(json.length, 4); json.copy(head, 8);
  const size = Buffer.alloc(8); size.writeUInt32LE(4, 0); size.writeUInt32LE(head.length, 4);
  const output = Buffer.concat([size, head, ...chunks]);
  const decoded = parse(output);
  function verify(tree) {
    for (const item of Object.values(tree.files || {})) {
      if (item.files) { verify(item); continue; } if (item.unpacked || item.link) continue;
      const data = output.subarray(decoded.dataStart + Number(item.offset), decoded.dataStart + Number(item.offset) + item.size);
      if (data.length !== item.size) throw Error('Repacked archive verification failed');
      if (item.integrity) {
        if (sha(data) !== item.integrity.hash) throw Error('Repacked archive verification failed');
        if (Array.isArray(item.integrity.blocks)) {
          const bs = item.integrity.blockSize || 4194304;
          if (data.length > 0 && Math.ceil(data.length / bs) !== item.integrity.blocks.length) throw Error('Repacked archive verification failed');
          for (let i = 0, bi = 0; i < data.length; i += bs, bi++) if (sha(data.subarray(i, i + bs)) !== item.integrity.blocks[bi]) throw Error('Repacked archive verification failed');
        }
      }
    }
  }
  verify(decoded.header);
  return output;
}

function replace(bytes, targetArchive) {
  const temp = targetArchive + '.grok-ascii-wallpapers.tmp.' + process.pid;
  try { fs.writeFileSync(temp, bytes); fs.renameSync(temp, targetArchive); }
  catch (e) {
    try { fs.unlinkSync(temp); } catch {}
    if (e.code === 'EBUSY') throw Error('The app archive is in use. Close Grok Bot completely (including the tray icon) and try again.');
    if (['EACCES', 'EPERM'].includes(e.code)) throw Error('Permission denied writing to ' + targetArchive + '. Close Grok Bot completely and try again, or run PowerShell as Administrator.');
    throw e;
  }
}
function readReceipt(receiptPath, backupPath) {
  if (!fs.existsSync(receiptPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('invalid');
    return parsed;
  } catch { throw Error('Corrupt wallpaper receipt at ' + receiptPath + '; remove it or restore from ' + backupPath); }
}
function writeAtomic(target, data) {
  const tmp = target + '.tmp.' + process.pid + '.' + Date.now() + '.' + Math.random().toString(36).slice(2);
  try { fs.writeFileSync(tmp, data); fs.renameSync(tmp, target); }
  catch (e) { try { fs.unlinkSync(tmp); } catch {} throw e; }
}

function disableFuse(appDir, receipt) {
  const exe = exePath(appDir);
  if (!fs.existsSync(exe)) throw Error('Grok Bot.exe was not found at ' + exe);
  const bytes = fs.readFileSync(exe);
  const f = findFuse(bytes);
  if (!f) throw Error('Could not locate the Electron fuse wire in ' + exe);
  if (f.wire[4] === '0') return { changed: false, exe };
  if (f.wire[4] !== '1') throw Error('Unexpected Electron ASAR integrity fuse value');
  const backup = exe + '.grok-ascii-wallpapers.backup';
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, bytes, { flag: 'wx' });
  bytes[f.wireStart + 4] = 0x30; // '0'
  const tmp = exe + '.grok-ascii-wallpapers.tmp.' + process.pid;
  try { fs.writeFileSync(tmp, bytes); fs.renameSync(tmp, exe); }
  catch (e) {
    try { fs.unlinkSync(tmp); } catch {}
    if (e.code === 'EBUSY' || e.code === 'EACCES' || e.code === 'EPERM') throw Error('Could not update ' + exe + '. Close Grok Bot completely and try again.');
    throw e;
  }
  return { changed: true, exe, backup, original: sha(bytes) };
}

function main() {
  const rawAction = process.argv[2];
  const flags = new Set(process.argv.slice(2).filter(a => a.startsWith('--')));
  let action = rawAction;
  if (action === 'uninstall') action = 'restore';
  if (action === 'disable-fuse') {
    const resolved = resolveArchive();
    if (!resolved || !isFile(resolved)) throw Error('Grok Bot was not found at ' + resolved);
    const archive = resolved, appDir = appDirOf(archive);
    const receipt = archive + '.grok-ascii-wallpapers.json';
    const r = readReceipt(receipt, archive + '.grok-ascii-wallpapers.backup') || {};
    const out = disableFuse(appDir, r);
    if (out.changed) {
      r.exeBackup = out.backup;
      r.exeOriginal = out.original;
      r.fuseDisabledAt = new Date().toISOString();
      writeAtomic(receipt, JSON.stringify(r, null, 2));
      console.log('Electron ASAR integrity validation disabled. Original executable backed up at ' + out.backup);
    } else console.log('Electron ASAR integrity validation is already disabled.');
    return;
  }
  if (!['install', 'restore', 'verify', 'status'].includes(action)) throw Error('Use install, verify, status, restore, uninstall, or disable-fuse');
  const resolved = resolveArchive();
  if (!resolved || !isFile(resolved)) throw Error('Grok Bot was not found at ' + resolved);
  const archive = resolved;
  const appDir = appDirOf(archive);
  const backup = archive + '.grok-ascii-wallpapers.backup';
  const receipt = archive + '.grok-ascii-wallpapers.json';
  const current = fs.readFileSync(archive), digest = sha(current);
  const r = readReceipt(receipt, backup);

  if (action === 'restore') {
    // Restore the executable first when it was modified, then the archive.
    const exeBackup = r?.exeBackup || exePath(appDir) + '.grok-ascii-wallpapers.backup';
    if (r?.exeOriginal && fs.existsSync(exeBackup)) {
      const exe = exePath(appDir);
      const cur = fs.readFileSync(exe);
      if (sha(cur) !== r.exeOriginal) {
        const b = fs.readFileSync(exeBackup);
        if (sha(b) !== r.exeOriginal) throw Error('Executable backup checksum does not match');
        const tmp = exe + '.grok-ascii-wallpapers.restore.' + process.pid;
        fs.writeFileSync(tmp, b); fs.renameSync(tmp, exe);
        console.log('Original Grok Bot.exe restored.');
      }
    }
    if (!r || !fs.existsSync(backup)) throw Error('No wallpaper backup found');
    if (digest === r.original) { console.log('Original app is already restored.'); return; }
    if (digest !== r.patched) throw Error('The app has changed since installation (probably an update, which already removed the wallpapers). Nothing to restore.');
    const b = fs.readFileSync(backup); if (sha(b) !== r.original) throw Error('Backup checksum does not match');
    replace(b, archive); console.log('Original Grok Bot ' + (r.version || '') + ' restored. Reload its window to remove wallpapers.');
    if (r.exeOriginal) writeAtomic(receipt, JSON.stringify({ exeBackup: r.exeBackup, exeOriginal: r.exeOriginal, fuseDisabledAt: r.fuseDisabledAt }, null, 2));
    else { try { fs.unlinkSync(receipt); } catch {} }
    return;
  }

  // Find the clean archive: the backup when our patch is installed, otherwise the archive itself.
  let original = current, state = 'not installed';
  if (r && digest === r.patched) {
    if (!fs.existsSync(backup)) throw Error('Wallpapers are installed but the backup is missing');
    original = fs.readFileSync(backup);
    if (sha(original) !== r.original) throw Error('Original backup checksum does not match');
    state = 'installed';
  } else if (r && r.original && digest !== r.original) state = 'removed by an app update';

  const MOD_FILES = ['manage-grok-wallpapers.cjs', 'wallpaper-scenes.js', 'grok-wallpapers.js', 'grok-main-patch.js'];
  const modHash = sha(Buffer.concat(MOD_FILES.map(f => fs.readFileSync(path.join(__dirname, f)))));
  let modVersion = '0.0.0';
  try { modVersion = String(JSON.parse(fs.readFileSync(path.join(__dirname, 'version.json'), 'utf8'))?.version || '0.0.0').trim(); } catch {}
  const patches = {
    [PRELOAD]: fs.readFileSync(path.join(__dirname, 'wallpaper-scenes.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'grok-wallpapers.js'), 'utf8'),
    [MAIN]: fs.readFileSync(path.join(__dirname, 'grok-main-patch.js'), 'utf8')
  };
  const report = inspect(original, patches, appDir);
  const label = 'Grok Bot ' + report.version + ' (checked automatically)';
  for (const w of report.warnings) console.warn('Note: ' + w + '.');

  if (action === 'status') {
    console.log(label + ': wallpapers ' + state + (r?.installedAt ? ' (last installed for ' + r.version + ' at ' + r.installedAt + ')' : '') + '.');
    console.log('ASAR integrity fuse: ' + report.fuse + (r?.exeOriginal ? ' (executable already patched by this installer)' : '') + '.');
    console.log(report.errors.length ? 'Cannot be patched:\n - ' + report.errors.join('\n - ') : 'Ready to patch.');
    return;
  }
  const fuseBlock = report.errors.some(e => e.includes('ASAR integrity validation'));
  if (fuseBlock && !flags.has('--force-fuse')) {
    throw Error('Cannot patch ' + label + ':\n - ' + report.errors.join('\n - ') + '\nRun "disable-fuse" first (it backs up Grok Bot.exe), or pass --force-fuse to try anyway.');
  }
  const hardErrors = report.errors.filter(e => !e.includes('ASAR integrity validation'));
  if (hardErrors.length) throw Error('Cannot patch ' + label + ':\n - ' + hardErrors.join('\n - '));
  const patched = repack(original, patches);
  if (action === 'verify') { console.log(label + ': archive rebuild verified, with all packed file integrity hashes intact. No files changed.'); return; }
  if (digest === sha(patched)) { console.log('Latest ASCII wallpapers are installed for ' + label + '; checksum verified.'); return; }

  let createdBackup = false, movedOld = '', swapped = false;
  try {
    if (fs.existsSync(backup) && sha(fs.readFileSync(backup)) !== sha(original)) {
      const old = backup + '.' + (r?.version || 'previous') + '-' + Date.now();
      fs.renameSync(backup, old); movedOld = old;
    }
    if (!fs.existsSync(backup)) { fs.writeFileSync(backup, original, { flag: 'wx' }); createdBackup = true; }
    const next = {
      version: report.version, modVersion, modHash, verified: false,
      original: sha(original), patched: sha(patched),
      installedAt: new Date().toISOString(), backup,
      ...(r?.exeOriginal ? { exeBackup: r.exeBackup, exeOriginal: r.exeOriginal } : {})
    };
    replace(patched, archive); swapped = true;
    writeAtomic(receipt, JSON.stringify(next, null, 2));
    if (movedOld) console.log('Kept the backup from the previous app build at ' + movedOld);
    console.log('Installed ASCII wallpapers for ' + label + '. Original archive backed up at ' + backup);
  } catch (e) {
    if (swapped) { try { replace(original, archive); } catch {} }
    if (createdBackup) { try { fs.unlinkSync(backup); } catch {} }
    if (movedOld) { try { fs.renameSync(movedOld, backup); } catch {} }
    throw e;
  }
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { resolveArchive, replace, inspect, repack, parse, integrityFuse, disableFuse, main };
