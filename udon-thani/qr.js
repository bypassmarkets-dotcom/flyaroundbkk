// Small, self-contained QR code generator (byte mode, error correction M, versions 1-10).
// Based on the public-domain/ MIT QR Code algorithm by Kazuhiko Arase. No network or library needed.
//   QR.matrix(text) -> { size, modules }   QR.svg(text, { px, quiet, dark, light }) -> SVG markup
(function (global) {
  'use strict';
  var EXP = new Array(256), LOG = new Array(256);
  for (var i = 0; i < 8; i++) EXP[i] = 1 << i;
  for (i = 8; i < 256; i++) EXP[i] = EXP[i - 4] ^ EXP[i - 5] ^ EXP[i - 6] ^ EXP[i - 8];
  for (i = 0; i < 255; i++) LOG[EXP[i]] = i;
  function gexp(n) {
    while (n < 0) n += 255;
    while (n >= 256) n -= 255;
    return EXP[n];
  }
  function mul(a, b) {
    return a && b ? gexp(LOG[a] + LOG[b]) : 0;
  }
  // RS blocks for error correction level M: [count, totalCodewords, dataCodewords, ...] per version
  var RS = {
    1: [1, 26, 16],
    2: [1, 44, 28],
    3: [1, 70, 44],
    4: [2, 50, 32],
    5: [2, 67, 43],
    6: [4, 43, 27],
    7: [4, 49, 31],
    8: [2, 60, 38, 2, 61, 39],
    9: [3, 58, 36, 2, 59, 37],
    10: [4, 69, 43, 1, 70, 44],
  };
  var ALIGN = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50],
  };
  function utf8(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function rsTable(version) {
    var t = RS[version], blocks = [];
    for (var i = 0; i < t.length; i += 3) for (var n = 0; n < t[i]; n++) blocks.push({ total: t[i + 1], data: t[i + 2] });
    return blocks;
  }
  // exact byte capacity: dataCodewords*8 - mode(4) - count(8 or 16)
  function byteCapacity(version) {
    var blocks = rsTable(version), data = 0;
    for (var i = 0; i < blocks.length; i++) data += blocks[i].data;
    return Math.floor((data * 8 - 4 - (version < 10 ? 8 : 16)) / 8);
  }
  function makeDataCodewords(version, bytes) {
    var blocks = rsTable(version), totalData = 0, i;
    for (i = 0; i < blocks.length; i++) totalData += blocks[i].data;
    var bits = [], push = function (val, len) {
      for (var b = len - 1; b >= 0; b--) bits.push((val >>> b) & 1);
    };
    push(4, 4); // byte mode
    push(bytes.length, version < 10 ? 8 : 16);
    for (i = 0; i < bytes.length; i++) push(bytes[i], 8);
    var limit = totalData * 8;
    for (i = 0; i < 4 && bits.length < limit; i++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var words = [];
    for (i = 0; i < bits.length; i += 8) {
      var v = 0;
      for (var b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
      words.push(v);
    }
    var pad = [0xec, 0x11], p = 0;
    while (words.length < totalData) words.push(pad[p++ & 1]);
    return words;
  }
  function makeEcCodewords(data, ecCount) {
    // generator polynomial, high-to-low coefficients, leading coefficient omitted
    var gen = [1], i, j;
    for (i = 0; i < ecCount; i++) {
      var next = new Array(gen.length + 1);
      for (j = 0; j < next.length; j++) next[j] = 0;
      for (j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= mul(gen[j], gexp(i));
      }
      gen = next;
    }
    var msg = data.slice();
    for (i = 0; i < ecCount; i++) msg.push(0);
    for (i = 0; i < data.length; i++) {
      var coef = msg[i];
      if (!coef) continue;
      for (j = 1; j < gen.length; j++) msg[i + j] ^= mul(gen[j], coef);
    }
    return msg.slice(data.length);
  }
  function makeCodewords(version, bytes) {
    var blocks = rsTable(version), words = makeDataCodewords(version, bytes), pos = 0, i, j, made = [];
    for (i = 0; i < blocks.length; i++) {
      var data = words.slice(pos, pos + blocks[i].data);
      pos += blocks[i].data;
      made.push({ data: data, ec: makeEcCodewords(data, blocks[i].total - blocks[i].data) });
    }
    var out = [], maxData = 0, maxEc = 0;
    for (i = 0; i < made.length; i++) {
      maxData = Math.max(maxData, made[i].data.length);
      maxEc = Math.max(maxEc, made[i].ec.length);
    }
    for (i = 0; i < maxData; i++) for (j = 0; j < made.length; j++) if (i < made[j].data.length) out.push(made[j].data[i]);
    for (i = 0; i < maxEc; i++) for (j = 0; j < made.length; j++) if (i < made[j].ec.length) out.push(made[j].ec[i]);
    return out;
  }
  function bchDigit(v) {
    var d = 0;
    while (v) {
      d++;
      v >>>= 1;
    }
    return d;
  }
  var G15 = 0x537, G15_MASK = 0x5412, G18 = 0x1f25;
  function maskFn(mask, row, col) {
    switch (mask) {
      case 0: return (row + col) % 2 === 0;
      case 1: return row % 2 === 0;
      case 2: return col % 3 === 0;
      case 3: return (row + col) % 3 === 0;
      case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
      case 5: return ((row * col) % 2) + ((row * col) % 3) === 0;
      case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
      default: return (((row * col) % 3) + ((row + col) % 2)) % 2 === 0;
    }
  }
  function build(version, codewords, mask) {
    var size = version * 4 + 17, modules = [], r, c, i;
    for (r = 0; r < size; r++) {
      modules.push([]);
      for (c = 0; c < size; c++) modules[r].push(null);
    }
    // finder patterns and separators
    var finder = function (row, col) {
      for (var dr = -1; dr <= 7; dr++)
        for (var dc = -1; dc <= 7; dc++) {
          var rr = row + dr, cc = col + dc;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          var dark =
            (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) ||
            (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6)) ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
          modules[rr][cc] = dark;
        }
    };
    finder(0, 0);
    finder(size - 7, 0);
    finder(0, size - 7);
    // timing patterns
    for (i = 8; i < size - 8; i++) {
      if (modules[i][6] === null) modules[i][6] = i % 2 === 0;
      if (modules[6][i] === null) modules[6][i] = i % 2 === 0;
    }
    // alignment patterns
    var pos = ALIGN[version];
    for (i = 0; i < pos.length; i++)
      for (var j = 0; j < pos.length; j++) {
        var ar = pos[i], ac = pos[j];
        if (modules[ar][ac] !== null) continue;
        for (var dr = -2; dr <= 2; dr++)
          for (var dc = -2; dc <= 2; dc++)
            modules[ar + dr][ac + dc] = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      }
    // format information (error correction M: 00)
    var data = (0 << 3) | mask, d = data << 10;
    while (bchDigit(d) - bchDigit(G15) >= 0) d ^= G15 << (bchDigit(d) - bchDigit(G15));
    var bits = ((data << 10) | d) ^ G15_MASK;
    for (i = 0; i < 15; i++) {
      var mod = ((bits >> i) & 1) === 1;
      if (i < 6) modules[i][8] = mod;
      else if (i < 8) modules[i + 1][8] = mod;
      else modules[size - 15 + i][8] = mod;
      if (i < 8) modules[8][size - i - 1] = mod;
      else if (i < 9) modules[8][15 - i] = mod;
      else modules[8][14 - i] = mod;
    }
    modules[size - 8][8] = true;
    // version information (version 7 and above)
    if (version >= 7) {
      var v = version << 12;
      while (bchDigit(v) - bchDigit(G18) >= 0) v ^= G18 << (bchDigit(v) - bchDigit(G18));
      var vbits = (version << 12) | v;
      for (i = 0; i < 18; i++) {
        var vm = ((vbits >> i) & 1) === 1;
        modules[Math.floor(i / 3)][(i % 3) + size - 11] = vm;
        modules[(i % 3) + size - 11][Math.floor(i / 3)] = vm;
      }
    }
    // data bits
    var inc = -1, row = size - 1, bitIndex = 7, byteIndex = 0;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (;;) {
        for (var k = 0; k < 2; k++) {
          if (modules[row][col - k] === null) {
            var dark = false;
            if (byteIndex < codewords.length) dark = ((codewords[byteIndex] >>> bitIndex) & 1) === 1;
            if (maskFn(mask, row, col - k)) dark = !dark;
            modules[row][col - k] = dark;
            if (--bitIndex === -1) {
              byteIndex++;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || row >= size) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
    return modules;
  }
  function penalty(modules) {
    var size = modules.length, lost = 0, row, col, r, c, count, dark, same;
    // rule 1: runs of five or more
    for (row = 0; row < size; row++)
      for (col = 0; col < size; col++) {
        dark = modules[row][col];
        same = 0;
        for (r = -1; r <= 1; r++)
          for (c = -1; c <= 1; c++) {
            if (r === 0 && c === 0) continue;
            if (row + r < 0 || row + r >= size || col + c < 0 || col + c >= size) continue;
            if (modules[row + r][col + c] === dark) same++;
          }
        if (same > 5) lost += 3 + same - 5;
      }
    // rule 2: 2x2 blocks
    for (row = 0; row < size - 1; row++)
      for (col = 0; col < size - 1; col++) {
        count = 0;
        if (modules[row][col]) count++;
        if (modules[row + 1][col]) count++;
        if (modules[row][col + 1]) count++;
        if (modules[row + 1][col + 1]) count++;
        if (count === 0 || count === 4) lost += 3;
      }
    // rule 3: finder-like patterns
    for (row = 0; row < size; row++)
      for (col = 0; col < size - 6; col++)
        if (
          modules[row][col] && !modules[row][col + 1] && modules[row][col + 2] && modules[row][col + 3] &&
          modules[row][col + 4] && !modules[row][col + 5] && modules[row][col + 6]
        )
          lost += 40;
    for (col = 0; col < size; col++)
      for (row = 0; row < size - 6; row++)
        if (
          modules[row][col] && !modules[row + 1][col] && modules[row + 2][col] && modules[row + 3][col] &&
          modules[row + 4][col] && !modules[row + 5][col] && modules[row + 6][col]
        )
          lost += 40;
    // rule 4: balance of dark and light
    dark = 0;
    for (row = 0; row < size; row++) for (col = 0; col < size; col++) if (modules[row][col]) dark++;
    lost += Math.floor(Math.abs((100 * dark) / (size * size) - 50) / 5) * 10;
    return lost;
  }
  var cache = {};
  function matrix(text) {
    if (cache[text]) return cache[text];
    var bytes = utf8(text), version = 1;
    while (version <= 10 && byteCapacity(version) < bytes.length) version++;
    if (version > 10) return null;
    var codewords = makeCodewords(version, bytes), best = null, bestLost = 1e9;
    for (var mask = 0; mask < 8; mask++) {
      var m = build(version, codewords, mask), lost = penalty(m);
      if (lost < bestLost) {
        bestLost = lost;
        best = m;
      }
    }
    var out = { size: best.length, modules: best };
    cache[text] = out;
    return out;
  }
  function svg(text, opts) {
    opts = opts || {};
    var m = matrix(text);
    if (!m) return '';
    var quiet = opts.quiet == null ? 3 : opts.quiet, n = m.size + quiet * 2, d = '', r, c;
    for (r = 0; r < m.size; r++) {
      c = 0;
      while (c < m.size) {
        if (!m.modules[r][c]) {
          c++;
          continue;
        }
        var start = c;
        while (c < m.size && m.modules[r][c]) c++;
        d += 'M' + (start + quiet) + ' ' + (r + quiet) + 'h' + (c - start) + 'v1h' + (start - c) + 'z';
      }
    }
    var px = opts.px || 220, light = opts.light || '#ffffff', dark = opts.dark || '#0b0f14';
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 ' + n + ' ' + n +
      '" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="' + n + '" height="' + n + '" fill="' + light +
      '"/><path d="' + d + '" fill="' + dark + '"/></svg>'
    );
  }
  global.QR = { matrix: matrix, svg: svg };
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
