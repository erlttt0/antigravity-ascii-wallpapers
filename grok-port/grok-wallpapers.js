/* ASCII Wallpapers for Grok Bot. All artwork and preferences stay on this device. */
;(() => {
  'use strict';
  if (window.__grokAsciiInstalled) return;
  window.__grokAsciiInstalled = true;
  window.__grokAsciiVersion = '1.0.0';

  const KEY = 'grokAsciiWallpaperPreferences.v1';
  const themes = [{id:'clouds',name:'Cloud Drift',light:true,sky:'#b4d9ee',floor:'#cceaf8',beam:'#62b9f1',chrome:'#b7e1f3',panel:'#f1faff',card:'#f0faff',fg:'#203645',muted:'#476475',border:'#9bbdce',accent:'#367ca6',ink:'#fffef7',glyph:'#648798'},
    {id:'aurora',name:'Aurora',light:false,sky:'#061220',floor:'#0d2233',beam:'#1f6b62',chrome:'#0a1724',panel:'#0b1826',card:'#16283a',fg:'#e9f4f2',muted:'#a9c4c4',border:'#35506a',accent:'#7cf2b4',ink:'#7cf2b4',glyph:'#10202e'},
    {id:'lagoon',name:'Honu Lagoon',light:false,sky:'#286f70',floor:'#084d63',beam:'#45e0d9',chrome:'#1d6666',panel:'#103c45',card:'#225560',fg:'#effaf6',muted:'#bfdfdb',border:'#49868a',accent:'#a2e2c2',ink:'#e3dcaa',glyph:'#375957'},
    {id:'koi',name:'Koi Pond',light:false,sky:'#315c4f',floor:'#1c493e',beam:'#8ce2bd',chrome:'#2d584b',panel:'#193d34',card:'#315b4e',fg:'#f0f7e9',muted:'#c2d8c3',border:'#638c71',accent:'#dfc890',ink:'#ead0a1',glyph:'#475e39'},
    {id:'jelly',name:'Jellyfish',light:false,sky:'#0c2e3e',floor:'#07111f',beam:'#286db0',chrome:'#0b2c3e',panel:'#0b1520',card:'#172b39',fg:'#edf1f7',muted:'#b6c6d6',border:'#42566e',accent:'#e8a7d0',ink:'#bca5d2',glyph:'#2d3148'},
    {id:'boats',name:'Paper Boats',light:true,sky:'#badbd5',floor:'#d4e8df',beam:'#7ebdc1',chrome:'#c4dfd8',panel:'#f2faf5',card:'#f0f8f3',fg:'#263f3b',muted:'#49665e',border:'#a0bdb2',accent:'#3e7a71',ink:'#fffef2',glyph:'#69887c'},
    {id:'sakura',name:'Sakura',light:true,sky:'#f6dfe7',floor:'#fbeef2',beam:'#f3b8cc',chrome:'#f4dbe4',panel:'#fff7fa',card:'#fff4f7',fg:'#4a2d38',muted:'#7a5866',border:'#e2b8c7',accent:'#c2557d',ink:'#ffffff',glyph:'#a1576f'},
    {id:'fireflies',name:'Fireflies',light:false,sky:'#071a17',floor:'#102b21',beam:'#1b493a',chrome:'#0a1c17',panel:'#0b1b15',card:'#172c22',fg:'#f0f2df',muted:'#b9c8ad',border:'#425e48',accent:'#d5e59d',ink:'#d6df9c',glyph:'#374c2c'},
    {id:'moon',name:'Moonlit',light:false,sky:'#090c1a',floor:'#1e2c60',beam:'#263f91',chrome:'#101528',panel:'#0d1224',card:'#1e263c',fg:'#edf0fa',muted:'#bdc6df',border:'#465375',accent:'#ddd8ad',ink:'#8b9bc8',glyph:'#212943'},
    {id:'dunes',name:'Ember Dunes',light:false,sky:'#2b1534',floor:'#8a4a32',beam:'#c86a3e',chrome:'#231228',panel:'#1f1024',card:'#352032',fg:'#fbeadb',muted:'#d8b8a4',border:'#6a4352',accent:'#ffb46b',ink:'#ffd9a8',glyph:'#3a1f22'},
    {id:'rain',name:'Night Rain',light:false,sky:'#0a1120',floor:'#141d31',beam:'#24365a',chrome:'#0c1322',panel:'#0d1424',card:'#1a2438',fg:'#e8eef8',muted:'#aebbd2',border:'#3a4a68',accent:'#ffd27a',ink:'#8fb4e6',glyph:'#0d1526'},
    {id:'snow',name:'Snowfall',light:true,sky:'#c7d9e8',floor:'#eef4f9',beam:'#ffffff',chrome:'#d6e4ef',panel:'#f6fafd',card:'#f3f8fc',fg:'#1f3242',muted:'#4b6275',border:'#a9bfd0',accent:'#3a6f96',ink:'#ffffff',glyph:'#5e7d94'},
    {id:'lanterns',name:'Sky Lanterns',light:false,sky:'#0b1030',floor:'#141a40',beam:'#3a3470',chrome:'#0c1028',panel:'#0d1230',card:'#1b2146',fg:'#f4eee4',muted:'#c2bccf',border:'#3d4170',accent:'#ffb35c',ink:'#ffcf8a',glyph:'#1c1a3a'},
    {id:'meadow',name:'Windy Meadow',light:true,sky:'#cfe9f3',floor:'#dcefd0',beam:'#9fd38a',chrome:'#d4ebde',panel:'#f6fbf2',card:'#f3f9ee',fg:'#213a24',muted:'#4b6a4c',border:'#a9c9a0',accent:'#3f7f3a',ink:'#ffffff',glyph:'#5e8a52'},
    {id:'galaxy',name:'Spiral Galaxy',light:false,sky:'#06051a',floor:'#0e0a26',beam:'#3a2a7a',chrome:'#09071c',panel:'#0a081e',card:'#181436',fg:'#eeeaff',muted:'#b8b0d8',border:'#3c3570',accent:'#b9a3ff',ink:'#cbbcff',glyph:'#141030'},
    {id:'bamboo',name:'Bamboo Grove',light:true,sky:'#dcebdc',floor:'#e8f1e0',beam:'#b5d6a5',chrome:'#dbe9d6',panel:'#f6faf2',card:'#f2f8ee',fg:'#1f3520',muted:'#4d6a4a',border:'#a7c4a0',accent:'#3e7a36',ink:'#f4fbef',glyph:'#5f8754'},
    {id:'code',name:'Digital Rain',light:false,sky:'#020b06',floor:'#04140b',beam:'#0f5a2a',chrome:'#030d07',panel:'#04110a',card:'#0c2214',fg:'#d9ffe4',muted:'#8fc9a2',border:'#1f5a34',accent:'#5dff8a',ink:'#5dff8a',glyph:'#062a12'},
    {id:'tide',name:'Morning Tide',light:true,sky:'#fbe2d0',floor:'#cfe6ea',beam:'#ffd2b0',chrome:'#f5e0d4',panel:'#fffaf6',card:'#fdf6f0',fg:'#2a3440',muted:'#5a6670',border:'#d9c3b5',accent:'#2f7f95',ink:'#ffffff',glyph:'#7a8f99'},
    {id:'autumn',name:'Autumn Leaves',light:true,sky:'#f6e3c8',floor:'#efd3b0',beam:'#f0b070',chrome:'#f2dcc0',panel:'#fff8ef',card:'#fdf3e6',fg:'#3a2416',muted:'#6e5040',border:'#ddb994',accent:'#c0502a',ink:'#fff6e8',glyph:'#9a6040'},
    {id:'alpine',name:'Alpine Dawn',light:true,sky:'#d6cfee',floor:'#f8e2d4',beam:'#f3c9c6',chrome:'#e2d9f0',panel:'#fbf8ff',card:'#f7f3fd',fg:'#2a2545',muted:'#5a5478',border:'#c4b9de',accent:'#6a5aa8',ink:'#ffffff',glyph:'#8a80b4'},
    {id:'retro',name:'Retro Sunset',light:false,sky:'#0d0221',floor:'#1a0630',beam:'#7a1f8a',chrome:'#10032a',panel:'#10042a',card:'#22104a',fg:'#fbeaff',muted:'#d0b4e0',border:'#5a2a7a',accent:'#ff5ad8',ink:'#ff7ad8',glyph:'#2a0a3a'},
    {id:'lava',name:'Lava Lamp',light:false,sky:'#1a0726',floor:'#3a0d22',beam:'#8a2a3a',chrome:'#16061e',panel:'#170620',card:'#2c1230',fg:'#ffeede',muted:'#d8b4b4',border:'#5e2a44',accent:'#ff9a3c',ink:'#ffb070',glyph:'#2a0a18'},
    {id:'catnap',name:'Starry Catnap',light:false,sky:'#070a24',floor:'#1a1a50',beam:'#4b3fb0',chrome:'#0a0c28',panel:'#0b0e2a',card:'#1b1e44',fg:'#f1eeff',muted:'#bfbcdc',border:'#3f4078',accent:'#f0a95e',ink:'#ffc88a',glyph:'#1b1f4a'},
{id:'supercell',name:'Supercell',light:false,sky:'#262a18',floor:'#3a3820',beam:'#8a8a4a',chrome:'#22261a',panel:'#262a1c',card:'#363a26',fg:'#f6f4dc',muted:'#c8c6a0',border:'#5a5e3a',accent:'#ecd070',ink:'#f4f0b0',glyph:'#383c22'},
    {id:'vents',name:'Black Smokers',light:false,sky:'#040303',floor:'#140a08',beam:'#6a2a14',chrome:'#080505',panel:'#0a0706',card:'#1a1412',fg:'#fff2e6',muted:'#c8b4a8',border:'#3a2a24',accent:'#ff8a3a',ink:'#ffb040',glyph:'#1e1614'},
    {id:'candles',name:'Candlelight',light:false,sky:'#120804',floor:'#2e1a0c',beam:'#6a4018',chrome:'#140a05',panel:'#170c06',card:'#2a1a0e',fg:'#fff4e0',muted:'#d4bc98',border:'#4e3418',accent:'#ffc878',ink:'#ffd474',glyph:'#2a1a0e'},
    {id:'neon',name:'Neon Alley',light:false,sky:'#05030c',floor:'#120a20',beam:'#6a2aa0',chrome:'#08050f',panel:'#0a0614',card:'#1a1230',fg:'#f6eeff',muted:'#c4b4e0',border:'#44306e',accent:'#ff3fbf',ink:'#3ff0ff',glyph:'#150d24'},
    {id:'blackhole',name:'Black Hole',light:false,sky:'#04020a',floor:'#0a0614',beam:'#5a2a4a',chrome:'#06040c',panel:'#080610',card:'#18121e',fg:'#fff4e8',muted:'#cdb8b0',border:'#3e2a3a',accent:'#ffc46a',ink:'#ffc46a',glyph:'#120a12'},
    {id:'volcano',name:'Volcano',light:false,sky:'#0c0610',floor:'#2a0e10',beam:'#8a2a1a',chrome:'#100810',panel:'#120a12',card:'#261418',fg:'#ffeee2',muted:'#d4b4a8',border:'#5a2e2a',accent:'#ffa040',ink:'#ffa040',glyph:'#1e0e10'},
    {id:'starry',name:'Swirling Night',light:false,sky:'#10245e',floor:'#0c1838',beam:'#24458e',chrome:'#0e1e4a',panel:'#10204e',card:'#1c3266',fg:'#f6f4e0',muted:'#bccae8',border:'#3a5aa0',accent:'#ffd84a',ink:'#ffd84a',glyph:'#24458e'},
    {id:'radar',name:'Radar Scope',light:false,sky:'#0c0702',floor:'#160c03',beam:'#6a4612',chrome:'#0e0803',panel:'#110a04',card:'#22160a',fg:'#fff2c4',muted:'#d4b880',border:'#4a3210',accent:'#ffc24a',ink:'#ffc24a',glyph:'#2e1e08'},
    {id:'saturn',name:'Ice Giant',light:false,sky:'#020a12',floor:'#05182a',beam:'#145a7a',chrome:'#030c16',panel:'#04101c',card:'#0e2030',fg:'#effdff',muted:'#a8d4e2',border:'#1e4a62',accent:'#6cd0e6',ink:'#b4f0fa',glyph:'#0e2a3e'},
    {id:'kelp',name:'Kelp Forest',light:false,sky:'#2a6e9e',floor:'#061c3a',beam:'#14385a',chrome:'#0a2440',panel:'#0c2846',card:'#163a5c',fg:'#eef6ff',muted:'#a8c4dc',border:'#2e5478',accent:'#f0cc64',ink:'#d4a83c',glyph:'#14385a'},
    {id:'glitch',name:'Signal Glitch',light:false,sky:'#050508',floor:'#0a0a12',beam:'#34344a',chrome:'#07070c',panel:'#09090e',card:'#18181f',fg:'#ffffff',muted:'#b4b4c8',border:'#34344a',accent:'#ff2a6a',ink:'#2af0ff',glyph:'#20202e'},
    {id:'peacock',name:'Peacock Feathers',light:false,sky:'#04100e',floor:'#081e1c',beam:'#14806e',chrome:'#06120f',panel:'#071613',card:'#102a26',fg:'#eefff6',muted:'#a4d4c4',border:'#1e5048',accent:'#f4d860',ink:'#38d0bc',glyph:'#0e3430'},
    {id:'blueprint',name:'Blueprint',light:false,sky:'#0f3c8c',floor:'#0a2c6c',beam:'#5a86d0',chrome:'#0d3478',panel:'#0e387e',card:'#1a4892',fg:'#ffffff',muted:'#cfe2ff',border:'#5a86d0',accent:'#ffd84a',ink:'#cfe2ff',glyph:'#2a5aa8'},
    {id:'stainedglass',name:'Stained Glass',light:false,sky:'#1e1814',floor:'#2a221c',beam:'#5a4c44',chrome:'#1a1511',panel:'#1e1814',card:'#2e2620',fg:'#fff4d0',muted:'#d4c4a8',border:'#4a3e34',accent:'#f0b02a',ink:'#f0b02a',glyph:'#3a302c'},
    {id:'inkwash',name:'Ink Wash',light:true,sky:'#f3eee2',floor:'#e9e2d2',beam:'#d8d2c4',chrome:'#ece6d8',panel:'#faf8f2',card:'#f3efe4',fg:'#1e1e1e',muted:'#5a5a58',border:'#cfc8b8',accent:'#c4302a',ink:'#ffffff',glyph:'#8e8e8e'},
    {id:'glacier',name:'Ice Cave',light:true,sky:'#d8ecf8',floor:'#cfe6f0',beam:'#aee0f6',chrome:'#d4eaf4',panel:'#f4fbff',card:'#eaf6fc',fg:'#123a54',muted:'#3e6680',border:'#9ccbe2',accent:'#1e88c8',ink:'#ffffff',glyph:'#5a8aa8'},
    {id:'balloons',name:'Hot Air Balloons',light:true,sky:'#f2c4dc',floor:'#eef4dc',beam:'#ffe2ee',chrome:'#f2dce6',panel:'#fffaf8',card:'#fdf2f4',fg:'#3a2a32',muted:'#6e5a64',border:'#e0c4d0',accent:'#e0508a',ink:'#ffffff',glyph:'#a07888'},
    {id:'reef',name:'Coral Reef',light:true,sky:'#6ad4e6',floor:'#c4eeee',beam:'#a8f0f4',chrome:'#bfe8ee',panel:'#f2fcfc',card:'#eaf8f8',fg:'#1e3a44',muted:'#486a74',border:'#9ccad2',accent:'#e0506a',ink:'#ffffff',glyph:'#5a8a94'},
    {id:'popart',name:'Pop Art',light:true,sky:'#fff4d4',floor:'#ffeec4',beam:'#ffe02a',chrome:'#fff0c8',panel:'#fffbec',card:'#fff6dc',fg:'#111111',muted:'#4a4a4a',border:'#111111',accent:'#ff2a2a',ink:'#ffffff',glyph:'#2a64ff'},
    {id:'cranes',name:'Paper Cranes',light:true,sky:'#e6ddf0',floor:'#fbf3e6',beam:'#f4c8d4',chrome:'#ece4ee',panel:'#fdfaff',card:'#f8f2f8',fg:'#3a2e3e',muted:'#6a5a6e',border:'#d4c4d8',accent:'#c8506e',ink:'#ffffff',glyph:'#8a7a8e'},
    {id:'tea',name:'Matcha',light:true,sky:'#f4f0e2',floor:'#e6dcc4',beam:'#c4dc84',chrome:'#ece6d4',panel:'#fbf9f0',card:'#f4efe0',fg:'#24201c',muted:'#5e5446',border:'#d4c8a8',accent:'#6e9a2e',ink:'#ffffff',glyph:'#8a7a5a'},
    {id:'oasis',name:'Desert Oasis',light:true,sky:'#f6d8a0',floor:'#f0d8a0',beam:'#ffe6b0',chrome:'#f2e0bc',panel:'#fffaee',card:'#fcf2de',fg:'#3a2c1a',muted:'#6e5a3e',border:'#dcc49a',accent:'#2e8a6a',ink:'#ffffff',glyph:'#9a8058'},
    {id:'lavender',name:'Lavender Fields',light:true,sky:'#ffd8c4',floor:'#e8cce8',beam:'#e4c4f0',chrome:'#f0dce6',panel:'#fdf8fc',card:'#f8eef6',fg:'#36283e',muted:'#685874',border:'#d6bed8',accent:'#8a5ac8',ink:'#ffffff',glyph:'#8a7a96'},
    {id:'windmills',name:'Windmills',light:true,sky:'#aeb4bf',floor:'#eeede6',beam:'#d9dce2',chrome:'#dcdee2',panel:'#f8f8f6',card:'#f0f0ec',fg:'#22262c',muted:'#50565e',border:'#b8bcc4',accent:'#e04a5a',ink:'#ffffff',glyph:'#6a707a'},
    {id:'island',name:'Island Palms',light:true,sky:'#7ccaf0',floor:'#2aa0c0',beam:'#a8e8f0',chrome:'#c4e6f2',panel:'#f2fbfe',card:'#eaf6fa',fg:'#16323e',muted:'#40606c',border:'#94c4d4',accent:'#1a8ab0',ink:'#ffffff',glyph:'#4e7a88'},
    {id:'opart',name:'Moire',light:true,sky:'#f7f7f3',floor:'#efefea',beam:'#dcdcd6',chrome:'#efefea',panel:'#fbfbf8',card:'#f2f2ee',fg:'#121212',muted:'#555555',border:'#cfcfc8',accent:'#e23a3a',ink:'#ffffff',glyph:'#444444'},
    {id:'zen',name:'Zen Garden',light:true,sky:'#f4ece0',floor:'#ece2d2',beam:'#e8dcc8',chrome:'#ece4d8',panel:'#fbf8f2',card:'#f6f0e6',fg:'#2e2a22',muted:'#625a4c',border:'#d4c8b4',accent:'#5a8a4a',ink:'#ffffff',glyph:'#8a8270'},
    {id:'forest',name:'Pine Forest',light:true,sky:'#9fd4cc',floor:'#c8e2b8',beam:'#fff4c8',chrome:'#d4ecdc',panel:'#eef8ea',card:'#e6f4dc',fg:'#1d3a2a',muted:'#46685a',border:'#a8c8b0',accent:'#2f7a4a',ink:'#ffffff',glyph:'#4a7a5a'},
    {id:'beach',name:'Sunset Beach',light:true,sky:'#ffd2a8',floor:'#2a94b8',beam:'#ffe0b0',chrome:'#ffd8c0',panel:'#fff6ec',card:'#ffefe0',fg:'#3a2430',muted:'#7a5a5a',border:'#e0b8a8',accent:'#e05a6a',ink:'#ffffff',glyph:'#9a6a5a'},
    {id:'rainforest',name:'Rainforest',light:false,sky:'#04140f',floor:'#0a2418',beam:'#2a8a4a',chrome:'#061a12',panel:'#08211a',card:'#123026',fg:'#e8ffe8',muted:'#a8d4b4',border:'#2a5a42',accent:'#8ae06a',ink:'#d8ffb0',glyph:'#1b5a3a'},
    {id:'harbor',name:'Moonlit Harbor',light:false,sky:'#2a2a58',floor:'#0a1830',beam:'#ffd8a0',chrome:'#141c38',panel:'#101a34',card:'#1e2a4a',fg:'#fff4e0',muted:'#c4b8c8',border:'#4a4a70',accent:'#ffb070',ink:'#ffe8c0',glyph:'#2a3a60'},
    {id:'canyon',name:'Canyon Night',light:false,sky:'#100a24',floor:'#160a18',beam:'#ff9a6a',chrome:'#1a0e20',panel:'#160c1c',card:'#2a1626',fg:'#fff0e0',muted:'#d4b8c0',border:'#5a303a',accent:'#ffb070',ink:'#ffe8c0',glyph:'#6a2e3a'},
    {id:'character',name:'Bot Character',light:false,sky:'#0d1224',floor:'#1e263c',beam:'#263f91',chrome:'#101528',panel:'#0d1224',card:'#1e263c',fg:'#edf0fa',muted:'#bdc6df',border:'#465375',accent:'#8b9bc8',ink:'#cbd4ee',glyph:'#212943'}];

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const GLYPHS = ['ascii', 'braille', 'blocks', 'katakana'];
  const SCALES = ['fine', 'normal', 'chunky'];
  const ipc = (() => { try { return require('electron').ipcRenderer; } catch { return null; } })();
  let origChrome = '';

  let prefs = { v: 2, theme: 'moon', intensity: 100, paused: reduced.matches, recolor: true, glyphs: 'ascii', scale: 'normal', blur: 10, boxBlur: 14 };
  // The "Bot Character" theme is rebuilt at runtime from the current bot's profile picture.
  const CHARACTER_STUB = themes.find(t => t.id === 'character') || {
    id: 'character', name: 'Bot Character', light: false, sky: '#0d1224', floor: '#1e263c', beam: '#263f91',
    chrome: '#101528', panel: '#0d1224', card: '#1e263c', fg: '#edf0fa', muted: '#bdc6df', border: '#465375',
    accent: '#8b9bc8', ink: '#cbd4ee', glyph: '#212943'
  };
  let autoTheme = null, charKey = '', failedSig = '';
  let alive = true, open = false, canvas, ctx, host, shadow, styleEl, shell;
  let sceneW = 0, sceneH = 0, raf = 0, last = 0, time = 0, layoutRaf = 0;
  let previewRaf = 0, lastPreview = -1, observer, sizeObserver;
  let bootTimer = 0, bootTries = 0;

  // ---------- helpers ----------
  const make = (tag, attrs = {}, text = '') => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text) el.textContent = text;
    return el;
  };
  const on = (el, ev, fn) => el.addEventListener(ev, fn);
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const rgba = (hex, a) => {
    const h = String(hex || '#000').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  };
  const contrastText = hex => {
    const h = String(hex || '#000').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 < 150 ? '#ffffff' : '#101014';
  };
  const mix = (a, b, weightA) => {
    const read = hex => {
      const h = String(hex || '#000').replace('#', '');
      const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const A = read(a), B = read(b), w = Math.min(1, Math.max(0, weightA));
    const c = A.map((v, i) => Math.round(v * w + B[i] * (1 - w)));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  };
  const parse = v => { try { return JSON.parse(v); } catch { return null; } };
  const themeById = id => themes.find(t => t.id === id) || themes[0];

  function normalise() {
    const t = themes.find(x => x.id === prefs.theme);
    if (!t && prefs.theme !== 'character') prefs.theme = 'moon';
    prefs.intensity = clamp(Math.round(Number(prefs.intensity) || 100), 15, 100);
    prefs.paused = Boolean(prefs.paused);
    prefs.recolor = prefs.recolor !== false;
    prefs.glyphs = GLYPHS.includes(prefs.glyphs) ? prefs.glyphs : 'ascii';
    prefs.scale = SCALES.includes(prefs.scale) ? prefs.scale : 'normal';
    prefs.blur = clamp(Math.round(Number(prefs.blur)), 0, 32);
    if (!Number.isFinite(prefs.blur)) prefs.blur = 10;
    prefs.boxBlur = clamp(Math.round(Number(prefs.boxBlur)), 0, 32);
    if (!Number.isFinite(prefs.boxBlur)) prefs.boxBlur = 14;
  }
  function loadPrefs() {
    let migrated = false;
    try {
      const raw = parse(localStorage.getItem(KEY));
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        prefs = { ...prefs, ...raw };
        if (raw.v !== 2) {
          // Earlier builds defaulted to a much sharper scene; lift those saved values once.
          prefs.blur = Math.max(Number(prefs.blur) || 0, 12);
          prefs.boxBlur = Math.max(Number(prefs.boxBlur) || 0, 14);
          prefs.v = 2;
          migrated = true;
        }
      }
    } catch {}
    normalise();
    if (migrated) savePrefs();
  }
  function savePrefs() {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {}
  }

  // ---------- per-bot character theme ----------
  const byte = v => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = c => '#' + c.map(v => byte(v).toString(16).padStart(2, '0')).join('');
  const lumOf = c => (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000;
  const tint = (c, f) => c.map(v => f >= 0 ? v + (255 - v) * f : v * (1 + f));
  function toHsl(c) {
    const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
    h /= 6;
    const l = (mx + mn) / 2;
    const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    return [h, Math.min(1, s), l];
  }
  function fromHsl(h, s, l) {
    const f = n => {
      const k = (n + h * 12) % 12;
      const a = s * Math.min(l, 1 - l);
      return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
    };
    return [f(0), f(8), f(4)];
  }
  // Grok Bot paints bot avatars as layered background images (a CSS custom property, not an <img>),
  // so the profile picture has to be read out of computed style. The chat header is the open bot.
  // cost: reading computed style forces a style flush, so the walk is bounded and only the avatar's
  // own small subtree is inspected, never the whole sidebar. This runs on a timer, so keep it cheap.
  // Selector priority, not DOM order: the open bot's chat header avatar is the right picture.
  const AVATAR_SELECTORS = [
    '.sand-chat-header__identity',
    '.sand-chat-header',
    '.sand-agents-sidebar .sand-agent-item[aria-current="true"]',
    '.sand-agents-sidebar .sand-agent-item[data-active="true"]',
    '.sand-agents-sidebar .sand-agent-item'
  ];
  const MAX_KIDS = 12;
  const urlOf = bg => {
    const m = /url\(\s*(['"]?)([^'")]+)\1\s*\)/.exec(bg || '');
    return m && m[2] ? m[2] : null;
  };
  const srcOf = el => (el && el.tagName === 'IMG' ? (el.currentSrc || el.src || '') : '');
  // A preference order: data: URLs are always readable, http(s) ones need CORS or the canvas taints.
  const rankUrl = u => (u.startsWith('data:') ? 0 : u.startsWith('blob:') ? 1 : /avatar|bot|profile|pfp/i.test(u) ? 2 : 3);
  // Best picture on screen for this element, the layer itself first.
  function bestUrl(el) {
    let best = null, bestRank = 9;
    const offer = u => { if (u && rankUrl(u) < bestRank) { best = u; bestRank = rankUrl(u); } };
    offer(srcOf(el) || urlOf(getComputedStyle(el).backgroundImage));
    if (bestRank === 0) return best;
    const kids = el.querySelectorAll('*');
    for (let n = 0; n < kids.length && n < MAX_KIDS; n++) {
      offer(srcOf(kids[n]) || urlOf(getComputedStyle(kids[n]).backgroundImage));
      if (bestRank === 0) break;
    }
    return best;
  }
  // The best picture for the current bot: check selectors in priority order so the open bot's
  // chat-header avatar wins over sidebar rows (querySelectorAll would return DOM order instead).
  function avatarSource() {
    for (const sel of AVATAR_SELECTORS) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const u = bestUrl(el);
      if (u) return u;
    }
    return null;
  }
  function botName() {
    const el = document.querySelector('.sand-chat-header__name') || document.querySelector('.sand-chat-header__identity');
    const name = el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
    return name && name.length < 42 ? name : 'Bot Character';
  }
  function buildAutoTheme(img) {
    const N = 28;
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true });
    const iw = img.naturalWidth || 64, ih = img.naturalHeight || 64;
    const s = Math.min(iw, ih);
    g.drawImage(img, (iw - s) / 2, (ih - s) / 2, s, s, 0, 0, N, N);
    const data = g.getImageData(0, 0, N, N).data;
    const l = new Uint8Array(N * N), a = new Uint8Array(N * N);
    const buckets = new Map();
    let rSum = 0, gSum = 0, bSum = 0, lumSum = 0, n = 0;
    let vivid = [120, 140, 200], vividScore = -1, lightest = [240, 244, 255], lightLum = -1, darkest = [24, 28, 44], darkLum = 999;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const al = data[i + 3];
      a[p] = al;
      const r = data[i], gg = data[i + 1], b = data[i + 2];
      const lum = (r * 299 + gg * 587 + b * 114) / 1000;
      l[p] = lum;
      if (al < 90) continue;
      n++; rSum += r; gSum += gg; bSum += b; lumSum += lum;
      if (lum > lightLum) { lightLum = lum; lightest = [r, gg, b]; }
      if (lum < darkLum) { darkLum = lum; darkest = [r, gg, b]; }
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
      const score = sat * (0.3 + 0.7 * lum / 255);
      if (score > vividScore) { vividScore = score; vivid = [r, gg, b]; }
      const k = ((r >> 4) << 8) | ((gg >> 4) << 4) | (b >> 4);
      const e = buckets.get(k);
      if (e) { e.n++; e.r += r; e.g += gg; e.b += b; }
      else buckets.set(k, { n: 1, r, g: gg, b });
    }
    if (!n) { n = 1; rSum = 180; gSum = 190; bSum = 210; lumSum = 190; }
    const avg = [rSum / n, gSum / n, bSum / n];
    const avgLum = lumSum / n;
    if (vividScore < 0.06) {
      const h = toHsl(avg);
      vivid = fromHsl((h[0] + 0.42) % 1, Math.max(0.45, h[1]), 0.52);
    }
    const light = avgLum > 160;
    const top = [...buckets.values()].sort((x, y) => y.n - x.n).slice(0, 5).map(e => [e.r / e.n, e.g / e.n, e.b / e.n]);
    const seed = top.length ? top.sort((x, y) => lumOf(x) - lumOf(y)) : [avg];
    const pal = [
      tint(darkest, -0.35), tint(vivid, -0.5), tint(avg, -0.28), vivid,
      tint(avg, 0.18), tint(avg, 0.44), tint(lightest, 0.2), tint(lightest, 0.58)
    ];
    if (seed.length > 2) pal.splice(3, 1, seed[Math.floor(seed.length * .7)]);
    pal.sort((x, y) => lumOf(x) - lumOf(y));
    const accent = tint(vivid, light ? -0.05 : 0.2);
    const sky = light ? tint(avg, 0.66) : tint(avg, -0.66);
    const floor = light ? tint(vivid, 0.5) : tint(vivid, -0.45);
    const chrome = light ? tint(avg, 0.56) : tint(avg, -0.74);
    const panel = light ? tint(avg, 0.82) : tint(avg, -0.7);
    const card = light ? tint(avg, 0.72) : tint(avg, -0.52);
    const fg = light ? tint(avg, -0.74) : tint(lightest, 0.58);
    return {
      id: 'character', name: botName(), light,
      sky: toHex(sky), floor: toHex(floor), beam: toHex(tint(vivid, 0.15)),
      chrome: toHex(chrome), panel: toHex(panel), card: toHex(card),
      fg: toHex(fg), muted: toHex(tint(avg, light ? -0.42 : 0.36)),
      border: toHex(tint(avg, light ? 0.02 : 0.16)),
      accent: toHex(accent), ink: toHex(tint(lightest, 0.55)),
      glyph: toHex(tint(vivid, light ? -0.3 : 0.1)),
      character: { n: N, l, a, pal: pal.map(toHex) }
    };
  }
  // The picture arrives over the network, so sampling it is asynchronous. Until a picture has been
  // read the theme stays on the stub, and the scene draws its own stand-in character instead.
  function announceCharacter() {
    if (!shadow) return;
    const card = shadow.querySelector('[data-theme="character"]');
    const name = card && card.querySelector('.name span');
    if (name) name.textContent = autoTheme.name;
    const preview = card && card.querySelector('canvas');
    if (preview) preview.dataset.previewKey = '';
  }
  function useCharacterStub() {
    if (!autoTheme || autoTheme.character) { autoTheme = { ...CHARACTER_STUB, name: botName() }; charKey = 'stub'; }
    else if (autoTheme.name !== botName()) autoTheme = { ...autoTheme, name: botName() };
    announceCharacter();
    if (prefs.theme === 'character') { apply(); schedule(); }
  }
  function adoptCharacter(img, sig) {
    try {
      autoTheme = buildAutoTheme(img);
      charKey = sig;
    } catch {
      useCharacterStub();
      return;
    }
    announceCharacter();
    if (prefs.theme === 'character') { apply(); schedule(); }
  }
  function refreshCharacter(force) {
    const url = avatarSource();
    if (!url) { useCharacterStub(); return; }
    const sig = url + '|' + botName();
    if (!force && sig === charKey && autoTheme) return;
    if (!force && sig === failedSig) return;   // already tried and failed this picture
    // A bare absolute path is an app resource: the renderer cannot fetch it, so stay on the stub.
    if (url[0] === '/') { useCharacterStub(); return; }
    const load = (cross, done) => {
      const img = new Image();
      if (cross) img.crossOrigin = 'anonymous';
      img.onload = () => { if (alive) adoptCharacter(img, sig); done(); };
      img.onerror = () => done();
      img.src = url;
    };
    // Read with CORS first so the pixels are readable; if the host refuses, fall back to the
    // uncorsored load, which either still works or leaves the theme on its stand-in character.
    load(true, () => { if (!autoTheme || charKey !== sig) load(false, () => { if (!autoTheme || charKey !== sig) { failedSig = sig; useCharacterStub(); } }); });
  }

  // ---------- theme tokens (Grok uses --sand-* design tokens) ----------
  const setVars = [];
  function setVar(name, value) {
    document.documentElement.style.setProperty(name, value, 'important');
    setVars.push(name);
  }
  function clearVars() {
    for (const name of setVars) document.documentElement.style.removeProperty(name);
    setVars.length = 0;
  }
  function themeTokens(t, glass) {
    const dark = !t.light;
    const fg = t.fg, accent = t.accent;
    // User bubbles get a deepened accent so light text keeps a readable contrast.
    const userFill = mix(accent, dark ? '#0b1018' : '#20242c', dark ? 0.42 : 0.68);
    const userText = contrastText(userFill);
    const a = glass ? 1 : 0; // 1 = translucent glass, 0 = opaque panels
    const al = (hex, alpha) => rgba(hex, glass ? alpha : 1);
    return {
      '--sand-bg-chrome': al(t.chrome, 0.74),
      '--sand-bg-pane': al(t.panel, 0.80),
      '--sand-bg-sidebar': al(t.chrome, 0.70),
      '--sand-bg-elevated': al(t.card, 0.93),
      '--sand-bg-elevated-hover': al(t.card, 0.99),
      '--sand-bg-hover': rgba(fg, 0.08),
      '--sand-bg-active': rgba(fg, 0.13),
      '--sand-bg-primary': fg,
      '--sand-bg-primary-hover': rgba(fg, 0.85),
      '--sand-bg-primary-disabled': rgba(fg, 0.16),
      '--sand-bg-luminous': t.sky,
      '--sand-bg-secondary': rgba(fg, 0.07),
      '--sand-bg-secondary-hover': rgba(fg, 0.12),
      '--sand-bg-secondary-active': rgba(fg, 0.18),
      '--sand-bg-secondary-disabled': rgba(fg, 0.03),
      '--sand-bg-tertiary': rgba(fg, 0.05),
      '--sand-bg-quaternary': rgba(fg, 0.03),
      '--sand-fill-bubble-agent': al(t.panel, 0.62),
      '--sand-fill-bubble-user': rgba(userFill, 0.94),
      '--sand-transcript-bubble-agent-fill': al(t.panel, 0.62),
      '--sand-transcript-bubble-user-fill': userFill,
      '--sand-transcript-bubble-user-text': userText,
      '--sand-transcript-bubble-user-focus': rgba(accent, 0.85),
      '--grok-aw-user-fill': userFill,
      '--grok-aw-user-text': userText,
      '--sand-text-on-accent': userText,
      '--sand-text-on-accent-primary': userText,
      '--sand-fill-attachment-card': al(t.card, 0.94),
      '--sand-fill-attachment-paper': al(t.panel, 0.96),
      '--sand-text-primary': fg,
      '--sand-text-secondary': rgba(fg, 0.78),
      '--sand-text-tertiary': rgba(fg, 0.64),
      '--sand-text-quaternary': rgba(fg, 0.48),
      '--sand-text-on-primary': dark ? t.chrome : t.panel,
      '--sand-text-inverted': t.sky,
      '--sand-icon-primary': rgba(fg, 0.9),
      '--sand-icon-secondary': rgba(fg, 0.64),
      '--sand-icon-tertiary': rgba(fg, 0.5),
      '--sand-icon-quaternary': rgba(fg, 0.3),
      '--sand-border-primary-translucent': rgba(fg, 0.42),
      '--sand-border-secondary-translucent': rgba(fg, 0.22),
      '--sand-border-tertiary-translucent': rgba(fg, 0.13),
      '--sand-border-quaternary-translucent': rgba(fg, 0.08),
      '--sand-border-pane': al(t.border, 0.85),
      '--sand-border-chrome': al(t.border, 0.85),
      '--sand-border-elevated': al(t.border, 0.85),
      '--sand-border-focus-primary': accent,
      '--sand-bg-accent-primary': accent,
      '--sand-bg-accent-primary-hover': rgba(accent, 0.86),
      '--sand-bg-accent-primary-disabled': rgba(accent, 0.26),
      '--sand-bg-accent-secondary': rgba(accent, 0.18),
      '--sand-bg-accent-secondary-hover': rgba(accent, 0.28),
      '--sand-bg-accent-bright': accent,
      '--sand-fill-accent-bubble-user': userFill,
      '--sand-text-accent-primary': accent,
      '--sand-text-accent-quaternary': rgba(accent, 0.22),
      '--sand-icon-accent-primary': accent,
      '--sand-border-accent-primary': accent,
      '--sand-border-accent-quaternary': rgba(accent, 0.26)
    };
  }

  function layoutCss(t) {
    const dark = !t.light;
    const glass = prefs.recolor;
    const paneA = glass ? 0.80 : 1;
    const sideA = glass ? 0.70 : 1;
    const cardA = glass ? 0.78 : 1;
    const boxBlur = 'var(--grok-aw-chat-blur, 14px)';
    const glow = rgba(dark ? t.sky : t.panel, 0.5);
    return `
      html.grok-aw-on, html.grok-aw-on body, html.grok-aw-on #root { background: transparent !important; }
      html.grok-aw-on { color-scheme: ${dark ? 'dark' : 'light'} !important; }
      html.grok-aw-on .sand-shell { background: transparent !important; background-color: transparent !important; }
      html.grok-aw-on .sand-chat,
      html.grok-aw-on .sand-chat-stage,
      html.grok-aw-on .sand-toolbar { background: transparent !important; }
      html.grok-aw-on .sand-agents-sidebar {
        background-color: ${rgba(t.chrome, sideA)} !important;
        border-right: 1px solid ${rgba(t.border, glass ? 0.35 : 0.8)} !important;
        transition: none !important;
      }
      html.grok-aw-on .sand-info-pane { background: transparent !important; }
      html.grok-aw-on .sand-info-pane__inner {
        background-color: ${rgba(t.panel, paneA)} !important;
        border-left: 1px solid ${rgba(t.border, glass ? 0.3 : 0.8)} !important;
        transition: none !important;
      }
      html.grok-aw-on .sand-info-pane__resize-line { background-color: ${rgba(t.border, 0.55)} !important; }
      html.grok-aw-on .sand-chat-input-dock > div:last-child { background-color: transparent !important; }
      html.grok-aw-on .sand-kit-message-input-frame {
        background-color: ${rgba(t.card, cardA)} !important;
        border: 1px solid ${rgba(t.border, glass ? 0.5 : 0.9)} !important;
        box-shadow: 0 10px 34px ${rgba(t.sky, glass ? 0.45 : 0.25)} !important;
        backdrop-filter: blur(${boxBlur}) saturate(1.08) !important;
        -webkit-backdrop-filter: blur(${boxBlur}) saturate(1.08) !important;
        transition-property: height, border-radius !important;
        text-shadow: none !important;
      }
      html.grok-aw-on .sand-chat,
      html.grok-aw-on .sand-agents-sidebar {
        text-shadow: 0 1px 2px ${glow}, 0 0 10px ${rgba(dark ? t.sky : t.panel, 0.4)};
      }
      html.grok-aw-on .sand-kit-message-input-frame,
      html.grok-aw-on .sand-message { text-shadow: none; }
      html.grok-aw-on ::selection { background: ${rgba(t.accent, 0.35)}; }
      html.grok-aw-on ::-webkit-scrollbar-thumb { background: ${rgba(t.muted, 0.4)}; border-radius: 8px; }
      html.grok-aw-on .sand-message {
        border-radius: 18px;
        /* The app scopes bubble colours on each transcript row; re-assert readable text here. */
        --sand-transcript-bubble-user-fill: var(--grok-aw-user-fill) !important;
        --sand-transcript-bubble-user-text: var(--grok-aw-user-text) !important;
        backdrop-filter: blur(${boxBlur}) saturate(1.06);
        -webkit-backdrop-filter: blur(${boxBlur}) saturate(1.06);
      }
      #grok-ascii-titlebar {
        position: fixed; top: 0; right: 0;
        width: var(--sand-window-controls-inset, 140px);
        height: var(--sand-window-controls-block, 51px);
        z-index: 2147482000; pointer-events: none; box-sizing: border-box;
        background: linear-gradient(180deg, ${rgba(t.chrome, 0.60)}, ${rgba(t.card, 0.48)});
        border-left: 1px solid ${rgba(t.border, 0.34)};
        border-bottom: 1px solid ${rgba(t.border, 0.28)};
        border-bottom-left-radius: 16px;
        border-top-right-radius: 10px;
        box-shadow: -10px 10px 30px ${rgba(t.sky, 0.22)}, inset 0 1px 0 ${rgba(t.fg, 0.12)};
        backdrop-filter: blur(${boxBlur}) saturate(1.15);
        -webkit-backdrop-filter: blur(${boxBlur}) saturate(1.15);
      }
      #grok-ascii-titlebar.is-max { border-radius: 0; }
    `;
  }

  // ---------- canvas ----------
  const OVERDRAW = 48;
  function ensureCanvas() {
    if (canvas) return;
    canvas = make('canvas', { id: 'grok-ascii-scene', 'aria-hidden': 'true' });
    Object.assign(canvas.style, {
      position: 'fixed', top: -OVERDRAW + 'px', left: -OVERDRAW + 'px',
      zIndex: '-1', pointerEvents: 'none', display: 'block',
      filter: 'blur(' + prefs.blur + 'px)'
    });
    document.body.insertBefore(canvas, document.body.firstChild);
    ctx = canvas.getContext('2d', { alpha: false });
  }
  function resize() {
    if (!canvas) return;
    const d = Math.min(devicePixelRatio || 1, 1.5);
    sceneW = Math.max(1, (window.innerWidth || document.documentElement.clientWidth || 1) + OVERDRAW * 2);
    sceneH = Math.max(1, (window.innerHeight || document.documentElement.clientHeight || 1) + OVERDRAW * 2);
    canvas.style.width = sceneW + 'px';
    canvas.style.height = sceneH + 'px';
    canvas.style.maxWidth = 'none';
    canvas.style.maxHeight = 'none';
    canvas.width = Math.round(sceneW * d);
    canvas.height = Math.round(sceneH * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function current() {
    if (prefs.theme === 'character') return autoTheme || CHARACTER_STUB;
    return themeById(prefs.theme);
  }
  let forceDraw = 0;
  function draw(force) {
    if (!ctx || !canvas || canvas.hidden) return;
    if (force) forceDraw++;
    drawAsciiScene(ctx, sceneW, sceneH, current(), time, 0.35 + 0.65 * prefs.intensity / 100, null, {
      energy: 0, pulse: 0, glyphs: prefs.glyphs, scale: prefs.scale, _fd: forceDraw
    });
  }
  function schedule() {
    cancelAnimationFrame(raf); raf = 0; last = performance.now();
    if (alive && !document.hidden && prefs.theme !== 'off' && !prefs.paused) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    if (!alive) return;
    if (now - last >= 33) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now; time += dt; draw();
      if (open && Math.floor(time * 5) !== lastPreview) { lastPreview = Math.floor(time * 5); previews(false); }
    }
    if (!prefs.paused) raf = requestAnimationFrame(tick); else raf = 0;
  }

  // ---------- native title bar (Windows overlay) ----------
  let lastOverlay = '', titlebarEl, windowState = { maximized: false };
  function overlaySymbol(hex) {
    const n = parseInt(String(hex || '#000000').slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 < 128 ? '#ffffff' : '#1a1a1a';
  }
  function syncWindowState() {
    if (titlebarEl) titlebarEl.classList.toggle('is-max', !!windowState.maximized);
  }
  function syncTitleBar(color, reset) {
    if (!ipc) return;
    if (reset) {
      if (lastOverlay === 'reset') return;
      lastOverlay = 'reset';
      try { ipc.send('grok-ascii-wallpaper:titlebar', { reset: true }); } catch {}
      return;
    }
    if (!/^#[0-9a-f]{6}$/i.test(String(color || ''))) return;
    const symbolColor = overlaySymbol(color);
    const key = 'T' + symbolColor;
    if (key === lastOverlay) return;
    lastOverlay = key;
    // A transparent overlay lets our rounded, translucent caption plate show through.
    try { ipc.send('grok-ascii-wallpaper:titlebar', { color: '#00000000', symbolColor, height: 51 }); } catch {}
  }
  try {
    if (ipc && ipc.on) ipc.on('grok-ascii-wallpaper:window-state', (_e, state) => {
      if (!state || typeof state !== 'object') return;
      windowState = state;
      syncWindowState();
    });
  } catch {}

  // ---------- appearance ----------
  function apply() {
    if (!shadow) return;
    const off = prefs.theme === 'off';
    const t = current();
    const html = document.documentElement;
    clearVars();
    syncTitleBar(t.chrome, off);
    if (off) {
      html.classList.remove('grok-aw-on');
      html.removeAttribute('data-grok-aw');
      html.style.removeProperty('--grok-aw-chat-blur');
      styleEl.textContent = '';
      if (canvas) canvas.hidden = true;
      if (titlebarEl) titlebarEl.style.display = 'none';
    } else {
      html.classList.add('grok-aw-on');
      html.setAttribute('data-grok-aw', t.id);
      html.style.setProperty('--grok-aw-chat-blur', prefs.boxBlur + 'px');
      const tokens = themeTokens(t, prefs.recolor);
      for (const [k, v] of Object.entries(tokens)) setVar(k, v);
      styleEl.textContent = layoutCss(t);
      if (canvas) canvas.hidden = false;
      if (titlebarEl) { titlebarEl.style.display = ''; syncWindowState(); }
    }
    if (host) {
      const ui = off ? { panel: '#121212', card: '#1f1f1f', fg: '#f5f5f5', muted: '#a3a3a3', border: '#3a3a3a', accent: '#7cb5ff' } : t;
      for (const k of ['panel', 'card', 'fg', 'muted', 'border', 'accent']) host.style.setProperty('--aw-' + k, ui[k]);
      host.style.visibility = 'visible';
    }
    const pause = shadow.querySelector('.pause');
    if (pause) {
      pause.textContent = prefs.paused ? 'Play' : 'Pause';
      pause.setAttribute('aria-pressed', String(prefs.paused));
      pause.disabled = off;
    }
    const range = shadow.querySelector('input[type=range]');
    const glyphs = shadow.querySelector('.glyphs');
    const scale = shadow.querySelector('.scale');
    const recolor = shadow.querySelector('.recolor');
    const blurRange = shadow.querySelector('input[aria-label="Wallpaper blur"]');
    const blurValue = shadow.querySelector('.blur-value');
    const chatBlurRange = shadow.querySelector('input[aria-label="Chat box blur"]');
    const chatBlurValue = shadow.querySelector('.chat-blur-value');
    if (range) { range.value = String(prefs.intensity); range.disabled = off; }
    if (blurRange) { blurRange.value = String(prefs.blur); blurRange.disabled = off; }
    if (blurValue) blurValue.textContent = prefs.blur + 'px';
    if (chatBlurRange) { chatBlurRange.value = String(prefs.boxBlur); chatBlurRange.disabled = off; }
    if (chatBlurValue) chatBlurValue.textContent = prefs.boxBlur + 'px';
    if (canvas) canvas.style.filter = prefs.blur > 0 ? `blur(${prefs.blur}px)` : 'none';
    if (glyphs) { glyphs.value = prefs.glyphs; glyphs.disabled = off; }
    if (scale) { scale.value = prefs.scale; scale.disabled = off; }
    if (recolor) { recolor.checked = prefs.recolor; recolor.disabled = off; }
    const value = shadow.querySelector('.intensity-value');
    if (value) value.textContent = prefs.intensity + '%';
    shadow.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === prefs.theme)));
    const curEl = shadow.querySelector('.current');
    const kindEl = shadow.querySelector('.kind');
    if (curEl) curEl.textContent = off ? 'Original appearance' : t.name;
    if (kindEl) kindEl.textContent = off ? '' : (t.light ? 'Light' : 'Dark');
    const status = shadow.querySelector('.status');
    if (status) status.textContent = off ? 'Original appearance restored' : `${t.name}, ${t.light ? 'light' : 'dark'} appearance`;
    previews(false);
    if (prefs.theme === 'character' && !autoTheme) refreshCharacter(false);
    schedule();
  }

  function select(id) {
    prefs.theme = id === 'off' || id === 'character' || themes.some(t => t.id === id) ? id : prefs.theme;
    if (prefs.theme === 'character') refreshCharacter(true);
    apply(); savePrefs();
    if (id === 'off') toggle(false);
  }

  // ---------- theme picker ----------
  const paletteIcon = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/></svg>';
  const closeIcon = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>';

  function build() {
    host = make('div', { id: 'grok-ascii-controls' });
    document.body.append(host);
    titlebarEl = make('div', { id: 'grok-ascii-titlebar', 'aria-hidden': 'true' });
    document.body.append(titlebarEl);
    shadow = host.attachShadow({ mode: 'open' });
    if (!styleEl) {
      styleEl = make('style', { id: 'grok-ascii-theme' });
      (document.head || document.documentElement).append(styleEl);
    }
    const css = make('style');
    css.textContent = `
      :host{all:initial;position:fixed;inset:0;width:0;height:0;z-index:2147483000;pointer-events:none;font-family:var(--aw-font,system-ui,-apple-system,"Segoe UI",sans-serif);color:var(--aw-fg,#f5f5f5);--aw-panel:#121212;--aw-card:#1f1f1f;--aw-fg:#f5f5f5;--aw-muted:#a3a3a3;--aw-border:#3a3a3a;--aw-accent:#7cb5ff;--aw-left:288px;--aw-width:440px;--aw-search-left:181px}
      *{box-sizing:border-box}button,input,select{font:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--aw-accent);outline-offset:2px}button:disabled{opacity:.45;cursor:default}[hidden]{display:none!important}
      .trigger{position:fixed;top:12px;left:calc(var(--aw-search-left, 181px) - 44px);pointer-events:auto;-webkit-app-region:no-drag;display:flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:1px solid color-mix(in srgb,var(--aw-border) 50%,transparent);border-radius:10px;color:var(--aw-fg);background:color-mix(in srgb,var(--aw-card) 72%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:background .12s,border-color .12s,transform .12s}
      .trigger:hover,.trigger[aria-expanded=true]{background:color-mix(in srgb,var(--aw-fg) 14%,transparent);border-color:color-mix(in srgb,var(--aw-border) 80%,transparent)}
      .trigger:active{transform:scale(.94)}
      .trigger svg{width:16px;height:16px}
      .scrim{position:fixed;inset:0;z-index:1;pointer-events:auto;background:rgba(6,8,14,.44);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:aw-fade .16s ease-out}
      .panel{position:fixed;top:50%;left:50%;z-index:2;transform:translate(-50%,-50%);bottom:auto;right:auto;width:min(940px,calc(100vw - 48px));height:min(620px,calc(100vh - 78px));display:grid;grid-template-columns:minmax(0,1fr) 250px;grid-template-rows:auto minmax(0,1fr);gap:10px 16px;pointer-events:auto;-webkit-app-region:no-drag;padding:14px;border:1px solid var(--aw-border);border-radius:16px;background:color-mix(in srgb,var(--aw-panel) 94%,transparent);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);color:var(--aw-fg);box-shadow:0 30px 90px #00000066,inset 0 1px 0 color-mix(in srgb,var(--aw-fg) 10%,transparent)}
      .panel:not([hidden]){animation:aw-pop .2s cubic-bezier(.2,.9,.3,1.1)}@keyframes aw-pop{from{opacity:0;transform:translate(-50%,-48%) scale(.97)}}@keyframes aw-fade{from{opacity:0}}
      .header{grid-column:1/-1;display:flex;align-items:center;gap:8px;height:24px;font-size:13px;white-space:nowrap}.header strong{font-weight:600}.count{color:var(--aw-muted);font-size:11px;font-variant-numeric:tabular-nums}
      .now{display:flex;align-items:baseline;gap:8px;min-height:16px;font-size:12px;white-space:nowrap}.current{overflow:hidden;text-overflow:ellipsis}.kind{color:var(--aw-muted);font-size:11px}.spacer{flex:1}
      .tools{display:flex;gap:2px}.tool{display:flex;align-items:center;justify-content:center;height:22px;padding:0 7px;border:0;border-radius:4px;color:var(--aw-muted);background:none;font-size:11px}.tool:hover{color:var(--aw-fg);background:color-mix(in srgb,var(--aw-fg) 8%,transparent)}.tool[aria-pressed=true]{color:var(--aw-fg)}
      .gallery{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0}
      .find{display:flex;gap:6px}.search{flex:1;min-width:0;height:28px;padding:0 10px;border:1px solid var(--aw-border);border-radius:6px;background:var(--aw-card);color:var(--aw-fg);font-size:12px}.search::placeholder{color:var(--aw-muted)}
      .shuffle{height:28px;padding:0 10px;border:1px solid var(--aw-border);border-radius:6px;background:var(--aw-card);color:var(--aw-fg);font-size:11px}.shuffle:hover{border-color:var(--aw-accent)}
      .filters{display:flex;padding:2px;border-radius:7px;background:color-mix(in srgb,var(--aw-fg) 7%,transparent)}.filter{flex:1;height:24px;border:0;border-radius:5px;background:none;color:var(--aw-muted);font-size:11px}.filter[aria-pressed=true]{background:var(--aw-card);color:var(--aw-fg);box-shadow:0 1px 3px #0000001f}
      .choices{flex:1;min-height:0;overflow-x:auto;overflow-y:hidden;display:grid;grid-auto-flow:column;grid-template-rows:repeat(2,minmax(0,1fr));grid-auto-columns:152px;align-content:start;gap:12px 10px;padding:3px 4px 10px 3px;scrollbar-width:thin;scroll-snap-type:x proximity;overscroll-behavior-x:contain}
      .choice{display:flex;flex-direction:column;gap:5px;padding:0;border:0;border-radius:6px;background:none;color:var(--aw-fg);text-align:left;min-width:0;scroll-snap-align:start}
      .preview{display:block;width:100%;aspect-ratio:8/5;height:auto;border-radius:6px;opacity:.85;transition:opacity .12s,transform .12s;background:#111}
      .choice:hover .preview,.choice:focus-visible .preview,.choice[aria-pressed=true] .preview{opacity:1}.choice:hover .preview{transform:translateY(-1px)}
      .choice[aria-pressed=true] .preview{box-shadow:0 0 0 2px var(--aw-panel),0 0 0 4px var(--aw-accent)}
      .name{display:flex;align-items:baseline;gap:6px;font-size:11px;line-height:1.2}.name span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.name .kind{font-size:10px}
      .empty{grid-column:1/-1;grid-row:1/-1;padding:24px 0;text-align:center;color:var(--aw-muted);font-size:12px}
      .side{display:flex;flex-direction:column;gap:10px;min-height:0;padding-left:16px;border-left:1px solid color-mix(in srgb,var(--aw-border) 55%,transparent)}
      .side-title{font-size:12px;font-weight:600;color:var(--aw-fg)}
      .settings{display:flex;flex-direction:column;gap:12px;min-height:0;overflow-y:auto;padding:2px 2px 2px 0;font-size:11px;color:var(--aw-muted);scrollbar-width:thin}
      .ctl{display:grid;grid-template-columns:1fr auto;align-items:center;gap:4px 8px}
      .ctl-name{font-size:11px;color:var(--aw-muted)}
      .ctl input[type=range]{grid-column:1/-1;width:100%;height:16px;margin:0;accent-color:var(--aw-fg)}
      .ctl select{grid-column:1/-1;width:100%;height:26px;padding:0 6px;border:1px solid var(--aw-border);border-radius:5px;background:var(--aw-card);color:var(--aw-fg);cursor:pointer}
      .ctl.check{display:flex;align-items:center;gap:7px;color:var(--aw-fg);cursor:pointer}
      .ctl.check input{width:13px;height:13px;margin:0;accent-color:var(--aw-fg)}
      .value{font-variant-numeric:tabular-nums;color:var(--aw-fg);font-size:11px}
      .status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      .foot{display:flex;gap:6px;align-items:center;margin-top:auto;color:var(--aw-muted);font-size:10px;white-space:nowrap}.foot .spacer{flex:1}
      @media(prefers-reduced-motion:reduce){.preview{transition:none}.panel:not([hidden]){animation:none}}
    `;
    shadow.append(css);

    const trigger = make('button', { class: 'trigger', type: 'button', 'aria-label': 'Choose wallpaper theme', 'aria-expanded': 'false', 'aria-controls': 'grok-theme-picker', title: 'Themes (Ctrl+Alt+W)' });
    trigger.innerHTML = paletteIcon;
    const panel = make('aside', { class: 'panel', id: 'grok-theme-picker', 'aria-label': 'ASCII wallpaper themes', hidden: '' });
    const scrim = make('div', { class: 'scrim', 'aria-hidden': 'true', hidden: '' });
    on(scrim, 'click', () => toggle(false));
    const header = make('div', { class: 'header' });
    header.append(make('strong', {}, 'Themes'), make('span', { class: 'count' }, String(themes.length)), make('span', { class: 'spacer' }));
    const now = make('div', { class: 'now' });
    now.append(make('span', { class: 'current' }), make('span', { class: 'kind' }));
    const tools = make('div', { class: 'tools' });
    const pause = make('button', { class: 'tool pause', type: 'button', title: 'Pause or resume the wallpaper', 'aria-pressed': 'false' }, 'Pause');
    const off = make('button', { class: 'tool reset', type: 'button', title: 'Restore the original Grok Bot appearance' }, 'Off');
    const close = make('button', { class: 'tool close', type: 'button', 'aria-label': 'Close theme picker' });
    close.innerHTML = closeIcon;
    tools.append(pause, off, close);
    header.append(tools);

    const find = make('div', { class: 'find' });
    const search = make('input', { class: 'search', type: 'search', placeholder: `Search ${themes.length} themes`, 'aria-label': 'Search themes', spellcheck: 'false' });
    const shuffle = make('button', { class: 'shuffle', type: 'button', title: 'Pick a random theme' }, 'Shuffle');
    find.append(search, shuffle);

    const filters = make('div', { class: 'filters', role: 'group', 'aria-label': 'Filter themes' });
    for (const [id, name] of [['all', 'All'], ['light', 'Light'], ['dark', 'Dark']]) {
      filters.append(make('button', { class: 'filter', type: 'button', 'data-filter': id, 'aria-pressed': String(id === 'all') }, name));
    }

    const choices = make('div', { class: 'choices', 'aria-label': 'Themes' });
    for (const t of themes) {
      const b = make('button', { class: 'choice', type: 'button', 'data-theme': t.id, 'aria-pressed': 'false', 'aria-label': `${t.name}, ${t.light ? 'light' : 'dark'}` });
      const preview = make('canvas', { class: 'preview', width: '200', height: '125', 'aria-hidden': 'true' });
      const name = make('span', { class: 'name', 'aria-hidden': 'true' });
      name.append(make('span', {}, t.name), make('span', { class: 'kind' }, t.light ? 'Light' : 'Dark'));
      b.append(preview, name);
      on(b, 'click', () => select(t.id));
      on(b, 'pointerenter', () => label(t));
      on(b, 'focus', () => label(t));
      choices.append(b);
    }
    const empty = make('div', { class: 'empty', hidden: '' }, 'No themes match');
    choices.append(empty);
    on(choices, 'pointerleave', () => label());
    on(choices, 'focusout', e => { if (!choices.contains(e.relatedTarget)) label(); });

    let filter = 'all';
    const applyFilter = () => {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      for (const b of choices.querySelectorAll('.choice')) {
        const t = themes.find(x => x.id === b.dataset.theme);
        const hit = (filter === 'all' || (filter === 'light') === t.light) && (!q || t.name.toLowerCase().includes(q) || t.id.includes(q));
        b.hidden = !hit; shown += hit;
      }
      empty.hidden = shown > 0;
      choices.scrollLeft = 0;
      previews(true);
    };
    on(search, 'input', applyFilter);
    on(search, 'keydown', e => {
      if (e.key !== 'Escape') e.stopPropagation();
      if (e.key === 'ArrowDown') { e.preventDefault(); choices.querySelector('.choice:not([hidden])')?.focus(); }
    });
    on(filters, 'click', e => {
      const b = e.target.closest('.filter'); if (!b) return;
      filter = b.dataset.filter;
      filters.querySelectorAll('.filter').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      applyFilter();
    });
    on(shuffle, 'click', () => {
      const pool = [...choices.querySelectorAll('.choice:not([hidden])')].map(b => b.dataset.theme).filter(id => id !== prefs.theme);
      if (!pool.length) return;
      const id = pool[Math.floor(Math.random() * pool.length)];
      select(id);
      shadow.querySelector(`[data-theme="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
    });

    const settings = make('div', { class: 'settings', id: 'grok-theme-settings' });
    const range = make('input', { type: 'range', min: '15', max: '100', step: '1', 'aria-label': 'Wallpaper intensity' });
    const intensityValue = make('span', { class: 'value intensity-value' }, '100%');
    const intensity = make('div', { class: 'ctl' });
    intensity.append(make('span', { class: 'ctl-name' }, 'Intensity'), intensityValue, range);
    const blurRange = make('input', { type: 'range', min: '0', max: '32', step: '1', 'aria-label': 'Wallpaper blur' });
    const blurValue = make('span', { class: 'value blur-value' });
    const blurLabel = make('div', { class: 'ctl' });
    blurLabel.append(make('span', { class: 'ctl-name' }, 'Wallpaper blur'), blurValue, blurRange);
    const chatBlurRange = make('input', { type: 'range', min: '0', max: '32', step: '1', 'aria-label': 'Chat box blur' });
    const chatBlurValue = make('span', { class: 'value chat-blur-value' });
    const chatBlurLabel = make('div', { class: 'ctl' });
    chatBlurLabel.append(make('span', { class: 'ctl-name' }, 'Chat box blur'), chatBlurValue, chatBlurRange);
    const glyphSelect = make('select', { class: 'glyphs', 'aria-label': 'Character style' });
    for (const [id, name] of [['ascii', 'ASCII'], ['braille', 'Braille'], ['blocks', 'Blocks'], ['katakana', 'Katakana']]) glyphSelect.append(make('option', { value: id }, name));
    const glyphLabel = make('div', { class: 'ctl' });
    glyphLabel.append(make('span', { class: 'ctl-name' }, 'Glyphs'), glyphSelect);
    const scaleSelect = make('select', { class: 'scale', 'aria-label': 'Grid density' });
    for (const [id, name] of [['fine', 'Fine'], ['normal', 'Normal'], ['chunky', 'Chunky']]) scaleSelect.append(make('option', { value: id }, name));
    const scaleLabel = make('div', { class: 'ctl' });
    scaleLabel.append(make('span', { class: 'ctl-name' }, 'Grid density'), scaleSelect);
    const recolor = make('label', { class: 'ctl check', title: 'Tint panels and text to match the scene' }, 'Theme app');
    const recolorBox = make('input', { type: 'checkbox', class: 'recolor' });
    recolor.prepend(recolorBox);
    settings.append(intensity, blurLabel, chatBlurLabel, glyphLabel, scaleLabel, recolor);

    const foot = make('div', { class: 'foot' });
    foot.append(make('span', {}, 'Grok Bot port'), make('span', { class: 'spacer' }), make('span', {}, 'Ctrl+Alt+W'));
    const gallery = make('div', { class: 'gallery' });
    gallery.append(now, find, filters, choices);
    const side = make('div', { class: 'side' });
    side.append(make('div', { class: 'side-title' }, 'Adjust'), settings, foot);
    panel.append(header, gallery, side, make('div', { class: 'status', 'aria-live': 'polite' }));
    shadow.append(trigger, scrim, panel);

    on(trigger, 'click', () => toggle(!open));
    on(close, 'click', () => toggle(false));
    on(off, 'click', () => select('off'));
    on(pause, 'click', () => { prefs.paused = !prefs.paused; apply(); savePrefs(); });
    const adjust = shadow.querySelector('.adjust');
    if (adjust) on(adjust, 'click', () => { settings.hidden = !settings.hidden; adjust.setAttribute('aria-expanded', String(!settings.hidden)); });
    on(range, 'input', () => { prefs.intensity = Number(range.value); shadow.querySelector('.intensity-value').textContent = prefs.intensity + '%'; draw(); });
    on(range, 'change', savePrefs);
    on(blurRange, 'input', () => {
      prefs.blur = Number(blurRange.value);
      blurValue.textContent = prefs.blur + 'px';
      if (canvas) canvas.style.filter = prefs.blur > 0 ? `blur(${prefs.blur}px)` : 'none';
    });
    on(blurRange, 'change', savePrefs);
    on(chatBlurRange, 'input', () => {
      prefs.boxBlur = Number(chatBlurRange.value);
      chatBlurValue.textContent = prefs.boxBlur + 'px';
      document.documentElement.style.setProperty('--grok-aw-chat-blur', prefs.boxBlur + 'px');
    });
    on(chatBlurRange, 'change', savePrefs);
    on(glyphSelect, 'change', () => { prefs.glyphs = glyphSelect.value; apply(); savePrefs(); previews(true); });
    on(scaleSelect, 'change', () => { prefs.scale = scaleSelect.value; draw(); savePrefs(); });
    on(recolorBox, 'change', () => { prefs.recolor = recolorBox.checked; apply(); savePrefs(); });

    function label(t) {
      const cur = t || (prefs.theme === 'off' ? null : current());
      shadow.querySelector('.current').textContent = cur ? cur.name : 'Original appearance';
      shadow.querySelector('.kind').textContent = cur ? (cur.light ? 'Light' : 'Dark') : '';
    }
    label();
    previews(true);
  }

  function previews(all = false) {
    if (!shadow || !open) return;
    if (!all) {
      if (prefs.theme === 'off') return;
      const t = current();
      const c = shadow.querySelector(`[data-theme="${t.id}"] canvas`);
      if (c && !c.parentNode.hidden) drawPreview(c, t);
      return;
    }
    cancelAnimationFrame(previewRaf); previewRaf = 0;
    const queue = [];
    for (const t of themes) {
      const c = shadow.querySelector(`[data-theme="${t.id}"] canvas`);
      if (!c || c.parentNode.hidden || c.dataset.previewKey === prefs.glyphs) continue;
      const eff = t.id === 'character' && autoTheme ? autoTheme : t;
      if (t.id === prefs.theme) drawPreview(c, eff); else queue.push([c, eff]);
    }
    if (!queue.length) return;
    let idx = 0;
    const step = () => {
      previewRaf = 0;
      if (!alive || !open || document.hidden) return;
      for (let n = 0; n < 6 && idx < queue.length;) {
        const [c, t] = queue[idx++];
        if (c.parentNode.hidden || c.dataset.previewKey === prefs.glyphs) continue;
        drawPreview(c, t); n++;
      }
      if (idx < queue.length) previewRaf = requestAnimationFrame(step);
    };
    previewRaf = requestAnimationFrame(step);
  }
  function drawPreview(c, t) {
    drawAsciiScene(c.getContext('2d'), c.width, c.height, t, 3.2, 0.95, null, { glyphs: prefs.glyphs, scale: 'normal' });
    c.dataset.previewKey = prefs.glyphs;
  }

  function toggle(value) {
    open = value;
    const panel = shadow?.querySelector('.panel');
    const scrim = shadow?.querySelector('.scrim');
    const trigger = shadow?.querySelector('.trigger');
    if (!panel) return;
    panel.hidden = !open;
    if (scrim) scrim.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) { refreshCharacter(false); previews(true); labelCurrent(); }
  }
  function labelCurrent() {
    if (!shadow) return;
    const cur = prefs.theme === 'off' ? null : current();
    shadow.querySelector('.current').textContent = cur ? cur.name : 'Original appearance';
    shadow.querySelector('.kind').textContent = cur ? (cur.light ? 'Light' : 'Dark') : '';
  }

  function syncLayout() {
    if (canvas) {
      const wantW = Math.max(1, (window.innerWidth || document.documentElement.clientWidth || 1) + OVERDRAW * 2);
      const wantH = Math.max(1, (window.innerHeight || document.documentElement.clientHeight || 1) + OVERDRAW * 2);
      if (Math.abs(wantW - sceneW) > 2 || Math.abs(wantH - sceneH) > 2) { resize(); draw(true); schedule(); }
    }
    const chat = document.querySelector('.sand-chat');
    if (!chat || !host) return;
    const r = chat.getBoundingClientRect();
    if (r.width < 40) return;
    host.style.setProperty('--aw-left', Math.round(r.left) + 'px');
    host.style.setProperty('--aw-width', Math.round(r.width) + 'px');
    const actions = document.querySelector('.sand-agents-sidebar__new-actions');
    const a = actions && actions.getBoundingClientRect();
    if (a && a.width > 20) host.style.setProperty('--aw-search-left', Math.round(a.left) + 'px');
    else host.style.setProperty('--aw-search-left', Math.round(r.left + 52) + 'px');
  }

  // ---------- boot ----------
  function data() { loadPrefs(); }
  function mount() {
    shell = document.querySelector('.sand-shell');
    if (!shell) return false;
    if (host) return true;
    ensureCanvas();
    resize();
    build();
    data();
    try { const ff = getComputedStyle(document.body).fontFamily; if (ff) host.style.setProperty('--aw-font', ff); } catch {}
    let onResize;
    try {
      sizeObserver = new ResizeObserver(() => {
        if (layoutRaf) cancelAnimationFrame(layoutRaf);
        layoutRaf = requestAnimationFrame(() => { layoutRaf = 0; onResize && onResize(); });
      });
      sizeObserver.observe(shell);
      sizeObserver.observe(document.body);
    } catch {}
    let resizeQueued = 0, resizeTimer = 0;
    onResize = () => {
      resize();
      syncLayout();
      draw(true);
      schedule();
      if (resizeQueued) cancelAnimationFrame(resizeQueued);
      resizeQueued = requestAnimationFrame(() => { resizeQueued = 0; resize(); syncLayout(); draw(true); schedule(); });
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resizeTimer = 0; resize(); syncLayout(); draw(true); schedule(); }, 120);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => { onResize(); setTimeout(onResize, 120); setTimeout(onResize, 400); });
    try { window.visualViewport && window.visualViewport.addEventListener('resize', onResize); window.visualViewport && window.visualViewport.addEventListener('scroll', onResize); } catch {}
    window.addEventListener('focus', onResize);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) onResize(); });
    try { const ro2 = new ResizeObserver(() => onResize()); ro2.observe(document.documentElement); if (shell) ro2.observe(shell); if (document.body) ro2.observe(document.body); } catch {}
    setInterval(() => { if (!alive || document.hidden) return; const wantW = Math.max(1, (window.innerWidth || 0) + OVERDRAW * 2); const wantH = Math.max(1, (window.innerHeight || 0) + OVERDRAW * 2); if (Math.abs(wantW - sceneW) > 2 || Math.abs(wantH - sceneH) > 2) { resize(); syncLayout(); draw(true); schedule(); } }, 250);
    syncLayout();
    try { if (!origChrome) origChrome = getComputedStyle(document.documentElement).getPropertyValue('--sand-bg-chrome').trim(); } catch {}
    apply();
    return true;
  }
  function boot() {
    if (!alive) return;
    if (!document.body) return;
    if (mount()) return;
    if (bootTries++ > 80) return;
    bootTimer = setTimeout(boot, 250);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else { last = performance.now(); schedule(); }
  });
  window.addEventListener('keydown', e => {
    const mac = /Mac/i.test(navigator.platform || '');
    if ((mac ? e.metaKey : e.ctrlKey) && e.altKey && String(e.key).toLowerCase() === 'w') {
      e.preventDefault(); e.stopPropagation();
      toggle(!open);
    } else if (e.key === 'Escape' && open) {
      toggle(false);
    }
  }, true);

  loadPrefs();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
  // If the shell is replaced during an in-app reload of the React tree, note it for the next tick.
  try {
    observer = new MutationObserver(() => {
      if (!alive || !shell || shell.isConnected) return;
      shell = null;
      if (host) { host.remove(); host = null; shadow = null; }
      bootTries = 0;
      clearTimeout(bootTimer);
      bootTimer = setTimeout(boot, 400);
    });
    observer.observe(document.documentElement, { childList: true, subtree: false });
  } catch {}
  // Switching bots changes the profile picture: rebuild the character theme when it does.
  setInterval(() => {
    if (prefs.theme === 'character' && document.body) refreshCharacter(false);
  }, 2500);
})();
