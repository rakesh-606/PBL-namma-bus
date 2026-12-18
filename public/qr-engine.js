(function (globalScope) {
  'use strict';

  // GF(256) log/exp tables with primitive polynomial 0x11D
  const EXP_TABLE = new Uint8Array(512);
  const LOG_TABLE = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = x;
    LOG_TABLE[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) {
    EXP_TABLE[i] = EXP_TABLE[i - 255];
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP_TABLE[LOG_TABLE[a] + LOG_TABLE[b]];
  }

  function rsGeneratorPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const nxt = new Array(poly.length + 1).fill(0);
      const factor = EXP_TABLE[i];
      for (let j = 0; j < poly.length; j++) {
        nxt[j] ^= poly[j];
        nxt[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = nxt;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const rem = data.concat(new Array(ecLen).fill(0));
    for (let i = 0; i < data.length; i++) {
      const coef = rem[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          rem[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return rem.slice(data.length);
  }

  // ISO/IEC 18004 EC Level M table for Versions 1..10
  const EC_M_TABLE = {
    1:  { totalData: 16,  ecPerBlock: 10, blocks: [[1, 16]] },
    2:  { totalData: 28,  ecPerBlock: 16, blocks: [[1, 28]] },
    3:  { totalData: 44,  ecPerBlock: 26, blocks: [[1, 44]] },
    4:  { totalData: 64,  ecPerBlock: 18, blocks: [[2, 32]] },
    5:  { totalData: 86,  ecPerBlock: 24, blocks: [[2, 43]] },
    6:  { totalData: 108, ecPerBlock: 16, blocks: [[4, 27]] },
    7:  { totalData: 124, ecPerBlock: 18, blocks: [[4, 31]] },
    8:  { totalData: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]] },
    9:  { totalData: 182, ecPerBlock: 22, blocks: [[3, 36], [2, 37]] },
    10: { totalData: 216, ecPerBlock: 26, blocks: [[4, 43], [1, 44]] }
  };

  const ALIGN_POS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50]
  };

  function utf8Bytes(str) {
    const s = String(str || '');
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(s));
    }
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
      } else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        const c2 = s.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3FF) << 10) | (c2 & 0x3FF));
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
      } else {
        out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
      }
    }
    return out;
  }

  function computeFormatBits(ecBits, mask) {
    const data = (ecBits << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function computeVersionBits(ver) {
    let rem = ver;
    for (let i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >> 11) * 0x1F25);
    }
    return (ver << 12) | rem;
  }

  function encode(text) {
    const raw = utf8Bytes(text);
    const n = raw.length;
    let ver = 0;
    for (let v = 1; v <= 10; v++) {
      const cap = EC_M_TABLE[v].totalData;
      const countBits = v <= 9 ? 8 : 16;
      if (4 + countBits + 8 * n <= cap * 8) {
        ver = v;
        break;
      }
    }
    if (!ver) throw new Error('QR payload exceeds supported length (213 bytes)');

    const spec = EC_M_TABLE[ver];
    const countBits = ver <= 9 ? 8 : 16;
    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    }

    pushBits(0x4, 4); // Byte mode
    pushBits(n, countBits);
    for (let i = 0; i < n; i++) pushBits(raw[i], 8);

    const capBits = spec.totalData * 8;
    const term = Math.min(4, capBits - bits.length);
    pushBits(0, term);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let bv = 0;
      for (let j = 0; j < 8; j++) bv = (bv << 1) | bits[i + j];
      dataCw.push(bv);
    }
    const pad = [0xEC, 0x11];
    let pi = 0;
    while (dataCw.length < spec.totalData) {
      dataCw.push(pad[pi & 1]);
      pi++;
    }

    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let bi = 0; bi < spec.blocks.length; bi++) {
      const count = spec.blocks[bi][0];
      const cwLen = spec.blocks[bi][1];
      for (let k = 0; k < count; k++) {
        const blk = dataCw.slice(offset, offset + cwLen);
        offset += cwLen;
        dataBlocks.push(blk);
        ecBlocks.push(rsRemainder(blk, spec.ecPerBlock));
      }
    }

    const codewords = [];
    let maxData = 0;
    for (let i = 0; i < dataBlocks.length; i++) {
      if (dataBlocks[i].length > maxData) maxData = dataBlocks[i].length;
    }
    for (let i = 0; i < maxData; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) codewords.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        codewords.push(ecBlocks[b][i]);
      }
    }

    const size = 17 + 4 * ver;
    const mat = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, val) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mat[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    }

    function drawFinder(tr, tc) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr;
          const c = tc + dc;
          if (r >= 0 && r < size && c >= 0 && c < size) {
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            setFunc(r, c, inOuter && (border || center));
          }
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    const apos = ALIGN_POS[ver];
    for (let ri = 0; ri < apos.length; ri++) {
      for (let ci = 0; ci < apos.length; ci++) {
        if ((ri === 0 && ci === 0) || (ri === 0 && ci === apos.length - 1) || (ri === apos.length - 1 && ci === 0)) {
          continue;
        }
        const cr = apos[ri];
        const cc = apos[ci];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFunc(cr + dr, cc + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        setFunc(8, i, 0);
        setFunc(i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, 0);
      setFunc(size - 1 - i, 8, 0);
    }
    setFunc(size - 8, 8, 1);

    if (ver >= 7) {
      const vbits = computeVersionBits(ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vbits >> i) & 1;
        const r = Math.floor(i / 3);
        const c = size - 11 + (i % 3);
        setFunc(r, c, bit);
        setFunc(c, r, bit);
      }
    }

    const bitStream = [];
    for (let i = 0; i < codewords.length; i++) {
      const cw = codewords[i];
      for (let b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1);
    }

    let bIdx = 0;
    let up = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = up ? (size - 1 - step) : step;
        for (let dc = 0; dc >= -1; dc--) {
          const c = col + dc;
          if (!isFunc[r][c]) {
            mat[r][c] = bIdx < bitStream.length ? bitStream[bIdx++] : 0;
          }
        }
      }
      up = !up;
    }

    function maskFn(m, r, c) {
      if (m === 0) return (r + c) % 2 === 0;
      if (m === 1) return r % 2 === 0;
      if (m === 2) return c % 3 === 0;
      if (m === 3) return (r + c) % 3 === 0;
      if (m === 4) return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      if (m === 5) return ((r * c) % 2) + ((r * c) % 3) === 0;
      if (m === 6) return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }

    const coords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    const coords2 = [
      [size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],
      [8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]
    ];

    function applyFormat(grid, mask) {
      const fbits = computeFormatBits(0, mask); // EC Level M = 00
      for (let i = 0; i < 15; i++) {
        const bit = (fbits >> (14 - i)) & 1;
        grid[coords1[i][0]][coords1[i][1]] = bit;
        grid[coords2[i][0]][coords2[i][1]] = bit;
      }
    }

    function penalty(grid) {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else {
            run = 1;
          }
        }
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) {
            run++;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else {
            run = 1;
          }
        }
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
        }
      }
      let dark = 0;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          dark += grid[r][c];
          if (c <= size - 11) {
            const p1 = grid[r][c]===1 && grid[r][c+1]===0 && grid[r][c+2]===1 && grid[r][c+3]===1 && grid[r][c+4]===1 && grid[r][c+5]===0 && grid[r][c+6]===1 && grid[r][c+7]===0 && grid[r][c+8]===0 && grid[r][c+9]===0 && grid[r][c+10]===0;
            const p2 = grid[r][c]===0 && grid[r][c+1]===0 && grid[r][c+2]===0 && grid[r][c+3]===0 && grid[r][c+4]===1 && grid[r][c+5]===0 && grid[r][c+6]===1 && grid[r][c+7]===1 && grid[r][c+8]===1 && grid[r][c+9]===0 && grid[r][c+10]===1;
            if (p1 || p2) score += 40;
          }
          if (r <= size - 11) {
            const q1 = grid[r][c]===1 && grid[r+1][c]===0 && grid[r+2][c]===1 && grid[r+3][c]===1 && grid[r+4][c]===1 && grid[r+5][c]===0 && grid[r+6][c]===1 && grid[r+7][c]===0 && grid[r+8][c]===0 && grid[r+9][c]===0 && grid[r+10][c]===0;
            const q2 = grid[r][c]===0 && grid[r+1][c]===0 && grid[r+2][c]===0 && grid[r+3][c]===0 && grid[r+4][c]===1 && grid[r+5][c]===0 && grid[r+6][c]===1 && grid[r+7][c]===1 && grid[r+8][c]===1 && grid[r+9][c]===0 && grid[r+10][c]===1;
            if (q1 || q2) score += 40;
          }
        }
      }
      const pct = Math.floor((dark * 100) / (size * size));
      score += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return score;
    }

    let bestGrid = null;
    let bestPen = 1e9;
    for (let m = 0; m < 8; m++) {
      const g = mat.map((row) => new Uint8Array(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && maskFn(m, r, c)) g[r][c] ^= 1;
        }
      }
      applyFormat(g, m);
      const p = penalty(g);
      if (p < bestPen) {
        bestPen = p;
        bestGrid = g;
      }
    }

    return { matrix: bestGrid, size, version: ver };
  }

  function renderSvg(text, opts) {
    const options = opts || {};
    const quiet = typeof options.quiet === 'number' ? options.quiet : 4;
    const fg = options.fg || '#090b12';
    const bg = options.bg || '#ffffff';
    const pxSize = options.pxSize || 240;
    const { matrix, size } = encode(text);
    const total = size + quiet * 2;
    let pathD = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          pathD += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${pxSize}" height="${pxSize}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${pathD}" fill="${fg}"/></svg>`;
  }

  // Compact half-block Unicode QR for terminal display
  function renderTerminal(text) {
    const { matrix, size } = encode(text);
    const q = 2;
    const total = size + q * 2;
    const isDark = (r, c) => {
      const mr = r - q;
      const mc = c - q;
      if (mr < 0 || mr >= size || mc < 0 || mc >= size) return false;
      return matrix[mr][mc] === 1;
    };
    const lines = [];
    for (let r = 0; r < total; r += 2) {
      let line = '  ';
      for (let c = 0; c < total; c++) {
        const top = isDark(r, c);
        const bot = r + 1 < total ? isDark(r + 1, c) : false;
        // Inverted for dark terminal backgrounds: light modules = solid white block
        if (!top && !bot) line += '█';
        else if (!top && bot) line += '▀';
        else if (top && !bot) line += '▄';
        else line += ' ';
      }
      lines.push(line);
    }
    return lines.join('\n');
  }

  // High-res downloadable PNG poster card (Browser Canvas)
  function renderBrandedCardDataUrl(opts) {
    if (typeof document === 'undefined') return '';
    const { text, title, subtitle, accent, badge } = opts;
    const { matrix, size } = encode(text);
    const W = 720;
    const H = 920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Deep obsidian background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#090b14');
    bgGrad.addColorStop(1, '#11162a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Top accent bar
    ctx.fillStyle = accent || '#22d3ee';
    ctx.fillRect(0, 0, W, 12);

    // Brand label
    ctx.textAlign = 'center';
    ctx.fillStyle = accent || '#22d3ee';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText('NAMMA BUS • MANGALURU LIVE TRANSPORT', W / 2, 72);

    // Main title
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 42px "Space Grotesk", sans-serif';
    ctx.fillText(title || 'Namma Bus', W / 2, 128);

    // Subtitle / badge
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle || 'Scan with your mobile camera to open instantly', W / 2, 168);

    // White rounded QR container with generous quiet zone
    const boxSize = 520;
    const boxX = (W - boxSize) / 2;
    const boxY = 210;
    const radius = 32;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(boxX + radius, boxY);
    ctx.lineTo(boxX + boxSize - radius, boxY);
    ctx.quadraticCurveTo(boxX + boxSize, boxY, boxX + boxSize, boxY + radius);
    ctx.lineTo(boxX + boxSize, boxY + boxSize - radius);
    ctx.quadraticCurveTo(boxX + boxSize, boxY + boxSize, boxX + boxSize - radius, boxY + boxSize);
    ctx.lineTo(boxX + radius, boxY + boxSize);
    ctx.quadraticCurveTo(boxX, boxY + boxSize, boxX, boxY + boxSize - radius);
    ctx.lineTo(boxX, boxY + radius);
    ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
    ctx.closePath();
    ctx.fill();

    // Draw crisp QR modules
    const quiet = 4;
    const total = size + quiet * 2;
    const cell = Math.floor(boxSize / total);
    const qrPixelW = cell * total;
    const ox = Math.floor(boxX + (boxSize - qrPixelW) / 2);
    const oy = Math.floor(boxY + (boxSize - qrPixelW) / 2);
    ctx.fillStyle = '#090b12';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
        }
      }
    }

    // Pill badge
    ctx.fillStyle = accent || '#22d3ee';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(badge || 'SCAN TO LAUNCH', W / 2, 782);

    // URL footer
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 21px "JetBrains Mono", monospace';
    const shownUrl = text.length > 48 ? text.slice(0, 45) + '...' : text;
    ctx.fillText(shownUrl, W / 2, 826);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Connect phone & laptop to same Wi-Fi or Hotspot while server is running', W / 2, 872);

    return canvas.toDataURL('image/png');
  }


  // Print-Ready High-Contrast PNG (pure black on crisp white with generous quiet-zone padding for A1/A0 posters)
  function renderPrintPngDataUrl(opts) {
    if (typeof document === 'undefined') return '';
    const { text, title, subtitle } = opts;
    const { matrix, size } = encode(text);
    const W = 960;
    const H = 1140;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Pure crisp white background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Subtle crisp black outer poster frame
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Header text
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 44px "Space Grotesk", Arial, sans-serif';
    ctx.fillText(title || 'Namma Bus', W / 2, 108);

    ctx.fillStyle = '#334155';
    ctx.font = '600 24px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(subtitle || 'Scan with your mobile camera to open Namma Bus', W / 2, 152);

    // Generous quiet zone (6 modules) around pure black QR modules
    const quiet = 6;
    const total = size + quiet * 2;
    const targetQrBox = 760;
    const cell = Math.floor(targetQrBox / total);
    const qrPixelW = cell * total;
    const ox = Math.floor((W - qrPixelW) / 2);
    const oy = 185;

    ctx.fillStyle = '#000000';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c]) {
          ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
        }
      }
    }

    // Crisp URL footer for manual fallback
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    const shownUrl = text.length > 56 ? text.slice(0, 53) + '...' : text;
    ctx.fillText(shownUrl, W / 2, 1010);

    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('NAMMA BUS • MANGALURU RURAL, CITY & EXPRESS TRANSPORT', W / 2, 1062);

    return canvas.toDataURL('image/png');
  }

  const exported = { encode, renderSvg, renderTerminal, renderBrandedCardDataUrl, renderPrintPngDataUrl };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    globalScope.NammaQR = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
