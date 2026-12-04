// ==UserScript==
// @name         K-GIF 回放截图
// @namespace    k_gif
// @version      0.1.6
// @description  回放时点“下一根”自动截 K 线面板，截图抽屉预览/删除，按项目导出 GIF
// @match        https://openmarket.xyz/chart/*
// @match        *://*.openmarket.*/*
// @noframe
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// ==/UserScript==

/* eslint-disable */
var gifenc = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../gifenc/package/src/index.js
  var src_exports = {};
  __export(src_exports, {
    GIFEncoder: () => GIFEncoder,
    applyPalette: () => applyPalette,
    default: () => src_default,
    nearestColor: () => nearestColor,
    nearestColorIndex: () => nearestColorIndex,
    nearestColorIndexWithDistance: () => nearestColorIndexWithDistance,
    prequantize: () => prequantize,
    quantize: () => quantize,
    snapColorsToPalette: () => snapColorsToPalette
  });

  // ../gifenc/package/src/constants.js
  var constants_default = {
    signature: "GIF",
    version: "89a",
    trailer: 59,
    extensionIntroducer: 33,
    applicationExtensionLabel: 255,
    graphicControlExtensionLabel: 249,
    imageSeparator: 44,
    // Header
    signatureSize: 3,
    versionSize: 3,
    globalColorTableFlagMask: 128,
    colorResolutionMask: 112,
    sortFlagMask: 8,
    globalColorTableSizeMask: 7,
    // Application extension
    applicationIdentifierSize: 8,
    applicationAuthCodeSize: 3,
    // Graphic control extension
    disposalMethodMask: 28,
    userInputFlagMask: 2,
    transparentColorFlagMask: 1,
    // Image descriptor
    localColorTableFlagMask: 128,
    interlaceFlagMask: 64,
    idSortFlagMask: 32,
    localColorTableSizeMask: 7
  };

  // ../gifenc/package/src/stream.js
  function createStream(initialCapacity = 256) {
    let cursor = 0;
    let contents = new Uint8Array(initialCapacity);
    return {
      get buffer() {
        return contents.buffer;
      },
      reset() {
        cursor = 0;
      },
      bytesView() {
        return contents.subarray(0, cursor);
      },
      bytes() {
        return contents.slice(0, cursor);
      },
      writeByte(byte) {
        expand(cursor + 1);
        contents[cursor] = byte;
        cursor++;
      },
      writeBytes(data, offset = 0, byteLength = data.length) {
        expand(cursor + byteLength);
        for (let i = 0; i < byteLength; i++) {
          contents[cursor++] = data[i + offset];
        }
      },
      writeBytesView(data, offset = 0, byteLength = data.byteLength) {
        expand(cursor + byteLength);
        contents.set(data.subarray(offset, offset + byteLength), cursor);
        cursor += byteLength;
      }
    };
    function expand(newCapacity) {
      var prevCapacity = contents.length;
      if (prevCapacity >= newCapacity) return;
      var CAPACITY_DOUBLING_MAX = 1024 * 1024;
      newCapacity = Math.max(
        newCapacity,
        prevCapacity * (prevCapacity < CAPACITY_DOUBLING_MAX ? 2 : 1.125) >>> 0
      );
      if (prevCapacity != 0) newCapacity = Math.max(newCapacity, 256);
      const oldContents = contents;
      contents = new Uint8Array(newCapacity);
      if (cursor > 0) contents.set(oldContents.subarray(0, cursor), 0);
    }
  }

  // ../gifenc/package/src/lzwEncode.js
  var BITS = 12;
  var DEFAULT_HSIZE = 5003;
  var MASKS = [
    0,
    1,
    3,
    7,
    15,
    31,
    63,
    127,
    255,
    511,
    1023,
    2047,
    4095,
    8191,
    16383,
    32767,
    65535
  ];
  function lzwEncode(width, height, pixels, colorDepth, outStream = createStream(512), accum = new Uint8Array(256), htab = new Int32Array(DEFAULT_HSIZE), codetab = new Int32Array(DEFAULT_HSIZE)) {
    const hsize = htab.length;
    const initCodeSize = Math.max(2, colorDepth);
    accum.fill(0);
    codetab.fill(0);
    htab.fill(-1);
    let cur_accum = 0;
    let cur_bits = 0;
    const init_bits = initCodeSize + 1;
    const g_init_bits = init_bits;
    let clear_flg = false;
    let n_bits = g_init_bits;
    let maxcode = (1 << n_bits) - 1;
    const ClearCode = 1 << init_bits - 1;
    const EOFCode = ClearCode + 1;
    let free_ent = ClearCode + 2;
    let a_count = 0;
    let ent = pixels[0];
    let hshift = 0;
    for (let fcode = hsize; fcode < 65536; fcode *= 2) {
      ++hshift;
    }
    hshift = 8 - hshift;
    outStream.writeByte(initCodeSize);
    output(ClearCode);
    const length = pixels.length;
    for (let idx = 1; idx < length; idx++) {
      next_block: {
        const c = pixels[idx];
        const fcode = (c << BITS) + ent;
        let i = c << hshift ^ ent;
        if (htab[i] === fcode) {
          ent = codetab[i];
          break next_block;
        }
        const disp = i === 0 ? 1 : hsize - i;
        while (htab[i] >= 0) {
          i -= disp;
          if (i < 0) i += hsize;
          if (htab[i] === fcode) {
            ent = codetab[i];
            break next_block;
          }
        }
        output(ent);
        ent = c;
        if (free_ent < 1 << BITS) {
          codetab[i] = free_ent++;
          htab[i] = fcode;
        } else {
          htab.fill(-1);
          free_ent = ClearCode + 2;
          clear_flg = true;
          output(ClearCode);
        }
      }
    }
    output(ent);
    output(EOFCode);
    outStream.writeByte(0);
    return outStream.bytesView();
    function output(code) {
      cur_accum &= MASKS[cur_bits];
      if (cur_bits > 0) cur_accum |= code << cur_bits;
      else cur_accum = code;
      cur_bits += n_bits;
      while (cur_bits >= 8) {
        accum[a_count++] = cur_accum & 255;
        if (a_count >= 254) {
          outStream.writeByte(a_count);
          outStream.writeBytesView(accum, 0, a_count);
          a_count = 0;
        }
        cur_accum >>= 8;
        cur_bits -= 8;
      }
      if (free_ent > maxcode || clear_flg) {
        if (clear_flg) {
          n_bits = g_init_bits;
          maxcode = (1 << n_bits) - 1;
          clear_flg = false;
        } else {
          ++n_bits;
          maxcode = n_bits === BITS ? 1 << n_bits : (1 << n_bits) - 1;
        }
      }
      if (code == EOFCode) {
        while (cur_bits > 0) {
          accum[a_count++] = cur_accum & 255;
          if (a_count >= 254) {
            outStream.writeByte(a_count);
            outStream.writeBytesView(accum, 0, a_count);
            a_count = 0;
          }
          cur_accum >>= 8;
          cur_bits -= 8;
        }
        if (a_count > 0) {
          outStream.writeByte(a_count);
          outStream.writeBytesView(accum, 0, a_count);
          a_count = 0;
        }
      }
    }
  }
  var lzwEncode_default = lzwEncode;

  // ../gifenc/package/src/rgb-packing.js
  function rgb888_to_rgb565(r, g, b) {
    return r << 8 & 63488 | g << 2 & 992 | b >> 3;
  }
  function rgba8888_to_rgba4444(r, g, b, a) {
    return r >> 4 | g & 240 | (b & 240) << 4 | (a & 240) << 8;
  }
  function rgb888_to_rgb444(r, g, b) {
    return r >> 4 << 8 | g & 240 | b >> 4;
  }

  // ../gifenc/package/src/pnnquant2.js
  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }
  function sqr(value) {
    return value * value;
  }
  function find_nn(bins, idx, hasAlpha) {
    var nn = 0;
    var err = 1e100;
    const bin1 = bins[idx];
    const n1 = bin1.cnt;
    const wa = bin1.ac;
    const wr = bin1.rc;
    const wg = bin1.gc;
    const wb = bin1.bc;
    for (var i = bin1.fw; i != 0; i = bins[i].fw) {
      const bin = bins[i];
      const n2 = bin.cnt;
      const nerr2 = n1 * n2 / (n1 + n2);
      if (nerr2 >= err) continue;
      var nerr = 0;
      if (hasAlpha) {
        nerr += nerr2 * sqr(bin.ac - wa);
        if (nerr >= err) continue;
      }
      nerr += nerr2 * sqr(bin.rc - wr);
      if (nerr >= err) continue;
      nerr += nerr2 * sqr(bin.gc - wg);
      if (nerr >= err) continue;
      nerr += nerr2 * sqr(bin.bc - wb);
      if (nerr >= err) continue;
      err = nerr;
      nn = i;
    }
    bin1.err = err;
    bin1.nn = nn;
  }
  function create_bin() {
    return {
      ac: 0,
      rc: 0,
      gc: 0,
      bc: 0,
      cnt: 0,
      nn: 0,
      fw: 0,
      bk: 0,
      tm: 0,
      mtm: 0,
      err: 0
    };
  }
  function create_bin_list(data, format) {
    const bincount = format === "rgb444" ? 4096 : 65536;
    const bins = new Array(bincount);
    const size = data.length;
    if (format === "rgba4444") {
      for (let i = 0; i < size; ++i) {
        const color = data[i];
        const a = color >> 24 & 255;
        const b = color >> 16 & 255;
        const g = color >> 8 & 255;
        const r = color & 255;
        const index = rgba8888_to_rgba4444(r, g, b, a);
        let bin = index in bins ? bins[index] : bins[index] = create_bin();
        bin.rc += r;
        bin.gc += g;
        bin.bc += b;
        bin.ac += a;
        bin.cnt++;
      }
    } else if (format === "rgb444") {
      for (let i = 0; i < size; ++i) {
        const color = data[i];
        const b = color >> 16 & 255;
        const g = color >> 8 & 255;
        const r = color & 255;
        const index = rgb888_to_rgb444(r, g, b);
        let bin = index in bins ? bins[index] : bins[index] = create_bin();
        bin.rc += r;
        bin.gc += g;
        bin.bc += b;
        bin.cnt++;
      }
    } else {
      for (let i = 0; i < size; ++i) {
        const color = data[i];
        const b = color >> 16 & 255;
        const g = color >> 8 & 255;
        const r = color & 255;
        const index = rgb888_to_rgb565(r, g, b);
        let bin = index in bins ? bins[index] : bins[index] = create_bin();
        bin.rc += r;
        bin.gc += g;
        bin.bc += b;
        bin.cnt++;
      }
    }
    return bins;
  }
  function quantize(rgba, maxColors, opts = {}) {
    const {
      format = "rgb565",
      clearAlpha = true,
      clearAlphaColor = 0,
      clearAlphaThreshold = 0,
      oneBitAlpha = false
    } = opts;
    if (!rgba || !rgba.buffer) {
      throw new Error("quantize() expected RGBA Uint8Array data");
    }
    if (!(rgba instanceof Uint8Array) && !(rgba instanceof Uint8ClampedArray)) {
      throw new Error("quantize() expected RGBA Uint8Array data");
    }
    const data = new Uint32Array(rgba.buffer);
    let useSqrt = opts.useSqrt !== false;
    const hasAlpha = format === "rgba4444";
    const bins = create_bin_list(data, format);
    const bincount = bins.length;
    const bincountMinusOne = bincount - 1;
    const heap = new Uint32Array(bincount + 1);
    var maxbins = 0;
    for (var i = 0; i < bincount; ++i) {
      const bin = bins[i];
      if (bin != null) {
        var d = 1 / bin.cnt;
        if (hasAlpha) bin.ac *= d;
        bin.rc *= d;
        bin.gc *= d;
        bin.bc *= d;
        bins[maxbins++] = bin;
      }
    }
    if (sqr(maxColors) / maxbins < 0.022) {
      useSqrt = false;
    }
    var i = 0;
    for (; i < maxbins - 1; ++i) {
      bins[i].fw = i + 1;
      bins[i + 1].bk = i;
      if (useSqrt) bins[i].cnt = Math.sqrt(bins[i].cnt);
    }
    if (useSqrt) bins[i].cnt = Math.sqrt(bins[i].cnt);
    var h, l, l2;
    for (i = 0; i < maxbins; ++i) {
      find_nn(bins, i, false);
      var err = bins[i].err;
      for (l = ++heap[0]; l > 1; l = l2) {
        l2 = l >> 1;
        if (bins[h = heap[l2]].err <= err) break;
        heap[l] = h;
      }
      heap[l] = i;
    }
    var extbins = maxbins - maxColors;
    for (i = 0; i < extbins; ) {
      var tb;
      for (; ; ) {
        var b1 = heap[1];
        tb = bins[b1];
        if (tb.tm >= tb.mtm && bins[tb.nn].mtm <= tb.tm) break;
        if (tb.mtm == bincountMinusOne)
          b1 = heap[1] = heap[heap[0]--];
        else {
          find_nn(bins, b1, false);
          tb.tm = i;
        }
        var err = bins[b1].err;
        for (l = 1; (l2 = l + l) <= heap[0]; l = l2) {
          if (l2 < heap[0] && bins[heap[l2]].err > bins[heap[l2 + 1]].err) l2++;
          if (err <= bins[h = heap[l2]].err) break;
          heap[l] = h;
        }
        heap[l] = b1;
      }
      var nb = bins[tb.nn];
      var n1 = tb.cnt;
      var n2 = nb.cnt;
      var d = 1 / (n1 + n2);
      if (hasAlpha) tb.ac = d * (n1 * tb.ac + n2 * nb.ac);
      tb.rc = d * (n1 * tb.rc + n2 * nb.rc);
      tb.gc = d * (n1 * tb.gc + n2 * nb.gc);
      tb.bc = d * (n1 * tb.bc + n2 * nb.bc);
      tb.cnt += nb.cnt;
      tb.mtm = ++i;
      bins[nb.bk].fw = nb.fw;
      bins[nb.fw].bk = nb.bk;
      nb.mtm = bincountMinusOne;
    }
    let palette = [];
    var k = 0;
    for (i = 0; ; ++k) {
      let r = clamp(Math.round(bins[i].rc), 0, 255);
      let g = clamp(Math.round(bins[i].gc), 0, 255);
      let b = clamp(Math.round(bins[i].bc), 0, 255);
      let a = 255;
      if (hasAlpha) {
        a = clamp(Math.round(bins[i].ac), 0, 255);
        if (oneBitAlpha) {
          const threshold = typeof oneBitAlpha === "number" ? oneBitAlpha : 127;
          a = a <= threshold ? 0 : 255;
        }
        if (clearAlpha && a <= clearAlphaThreshold) {
          r = g = b = clearAlphaColor;
          a = 0;
        }
      }
      const color = hasAlpha ? [r, g, b, a] : [r, g, b];
      const exists = existsInPalette(palette, color);
      if (!exists) palette.push(color);
      if ((i = bins[i].fw) == 0) break;
    }
    return palette;
  }
  function existsInPalette(palette, color) {
    for (let i = 0; i < palette.length; i++) {
      const p = palette[i];
      let matchesRGB = p[0] === color[0] && p[1] === color[1] && p[2] === color[2];
      let matchesAlpha = p.length >= 4 && color.length >= 4 ? p[3] === color[3] : true;
      if (matchesRGB && matchesAlpha) return true;
    }
    return false;
  }

  // ../gifenc/package/src/color.js
  function euclideanDistanceSquared(a, b) {
    var sum = 0;
    var n;
    for (n = 0; n < a.length; n++) {
      const dx = a[n] - b[n];
      sum += dx * dx;
    }
    return sum;
  }

  // ../gifenc/package/src/palettize.js
  function roundStep(byte, step) {
    return step > 1 ? Math.round(byte / step) * step : byte;
  }
  function prequantize(rgba, { roundRGB = 5, roundAlpha = 10, oneBitAlpha = null } = {}) {
    const data = new Uint32Array(rgba.buffer);
    for (let i = 0; i < data.length; i++) {
      const color = data[i];
      let a = color >> 24 & 255;
      let b = color >> 16 & 255;
      let g = color >> 8 & 255;
      let r = color & 255;
      a = roundStep(a, roundAlpha);
      if (oneBitAlpha) {
        const threshold = typeof oneBitAlpha === "number" ? oneBitAlpha : 127;
        a = a <= threshold ? 0 : 255;
      }
      r = roundStep(r, roundRGB);
      g = roundStep(g, roundRGB);
      b = roundStep(b, roundRGB);
      data[i] = a << 24 | b << 16 | g << 8 | r << 0;
    }
  }
  function applyPalette(rgba, palette, format = "rgb565") {
    if (!rgba || !rgba.buffer) {
      throw new Error("quantize() expected RGBA Uint8Array data");
    }
    if (!(rgba instanceof Uint8Array) && !(rgba instanceof Uint8ClampedArray)) {
      throw new Error("quantize() expected RGBA Uint8Array data");
    }
    if (palette.length > 256) {
      throw new Error("applyPalette() only works with 256 colors or less");
    }
    const data = new Uint32Array(rgba.buffer);
    const length = data.length;
    const bincount = format === "rgb444" ? 4096 : 65536;
    const index = new Uint8Array(length);
    const cache = new Array(bincount);
    const hasAlpha = format === "rgba4444";
    if (format === "rgba4444") {
      for (let i = 0; i < length; i++) {
        const color = data[i];
        const a = color >> 24 & 255;
        const b = color >> 16 & 255;
        const g = color >> 8 & 255;
        const r = color & 255;
        const key = rgba8888_to_rgba4444(r, g, b, a);
        const idx = key in cache ? cache[key] : cache[key] = nearestColorIndexRGBA(r, g, b, a, palette);
        index[i] = idx;
      }
    } else {
      const rgb888_to_key = format === "rgb444" ? rgb888_to_rgb444 : rgb888_to_rgb565;
      for (let i = 0; i < length; i++) {
        const color = data[i];
        const b = color >> 16 & 255;
        const g = color >> 8 & 255;
        const r = color & 255;
        const key = rgb888_to_key(r, g, b);
        const idx = key in cache ? cache[key] : cache[key] = nearestColorIndexRGB(r, g, b, palette);
        index[i] = idx;
      }
    }
    return index;
  }
  function nearestColorIndexRGBA(r, g, b, a, palette) {
    let k = 0;
    let mindist = 1e100;
    for (let i = 0; i < palette.length; i++) {
      const px2 = palette[i];
      const a2 = px2[3];
      let curdist = sqr2(a2 - a);
      if (curdist > mindist) continue;
      const r2 = px2[0];
      curdist += sqr2(r2 - r);
      if (curdist > mindist) continue;
      const g2 = px2[1];
      curdist += sqr2(g2 - g);
      if (curdist > mindist) continue;
      const b2 = px2[2];
      curdist += sqr2(b2 - b);
      if (curdist > mindist) continue;
      mindist = curdist;
      k = i;
    }
    return k;
  }
  function nearestColorIndexRGB(r, g, b, palette) {
    let k = 0;
    let mindist = 1e100;
    for (let i = 0; i < palette.length; i++) {
      const px2 = palette[i];
      const r2 = px2[0];
      let curdist = sqr2(r2 - r);
      if (curdist > mindist) continue;
      const g2 = px2[1];
      curdist += sqr2(g2 - g);
      if (curdist > mindist) continue;
      const b2 = px2[2];
      curdist += sqr2(b2 - b);
      if (curdist > mindist) continue;
      mindist = curdist;
      k = i;
    }
    return k;
  }
  function snapColorsToPalette(palette, knownColors, threshold = 5) {
    if (!palette.length || !knownColors.length) return;
    const paletteRGB = palette.map((p) => p.slice(0, 3));
    const thresholdSq = threshold * threshold;
    const dim = palette[0].length;
    for (let i = 0; i < knownColors.length; i++) {
      let color = knownColors[i];
      if (color.length < dim) {
        color = [color[0], color[1], color[2], 255];
      } else if (color.length > dim) {
        color = color.slice(0, 3);
      } else {
        color = color.slice();
      }
      const r = nearestColorIndexWithDistance(
        paletteRGB,
        color.slice(0, 3),
        euclideanDistanceSquared
      );
      const idx = r[0];
      const distanceSq = r[1];
      if (distanceSq > 0 && distanceSq <= thresholdSq) {
        palette[idx] = color;
      }
    }
  }
  function sqr2(a) {
    return a * a;
  }
  function nearestColorIndex(colors, pixel, distanceFn = euclideanDistanceSquared) {
    let minDist = Infinity;
    let minDistIndex = -1;
    for (let j = 0; j < colors.length; j++) {
      const paletteColor = colors[j];
      const dist = distanceFn(pixel, paletteColor);
      if (dist < minDist) {
        minDist = dist;
        minDistIndex = j;
      }
    }
    return minDistIndex;
  }
  function nearestColorIndexWithDistance(colors, pixel, distanceFn = euclideanDistanceSquared) {
    let minDist = Infinity;
    let minDistIndex = -1;
    for (let j = 0; j < colors.length; j++) {
      const paletteColor = colors[j];
      const dist = distanceFn(pixel, paletteColor);
      if (dist < minDist) {
        minDist = dist;
        minDistIndex = j;
      }
    }
    return [minDistIndex, minDist];
  }
  function nearestColor(colors, pixel, distanceFn = euclideanDistanceSquared) {
    return colors[nearestColorIndex(colors, pixel, distanceFn)];
  }

  // ../gifenc/package/src/index.js
  function GIFEncoder(opt = {}) {
    const { initialCapacity = 4096, auto = true } = opt;
    const stream = createStream(initialCapacity);
    const HSIZE = 5003;
    const accum = new Uint8Array(256);
    const htab = new Int32Array(HSIZE);
    const codetab = new Int32Array(HSIZE);
    let hasInit = false;
    return {
      reset() {
        stream.reset();
        hasInit = false;
      },
      finish() {
        stream.writeByte(constants_default.trailer);
      },
      bytes() {
        return stream.bytes();
      },
      bytesView() {
        return stream.bytesView();
      },
      get buffer() {
        return stream.buffer;
      },
      get stream() {
        return stream;
      },
      writeHeader,
      writeFrame(index, width, height, opts = {}) {
        const {
          transparent = false,
          transparentIndex = 0,
          delay = 0,
          palette = null,
          repeat = 0,
          // -1=once, 0=forever, >0=count
          colorDepth = 8,
          dispose = -1
        } = opts;
        let first = false;
        if (auto) {
          if (!hasInit) {
            first = true;
            writeHeader();
            hasInit = true;
          }
        } else {
          first = Boolean(opts.first);
        }
        width = Math.max(0, Math.floor(width));
        height = Math.max(0, Math.floor(height));
        if (first) {
          if (!palette) {
            throw new Error("First frame must include a { palette } option");
          }
          encodeLogicalScreenDescriptor(
            stream,
            width,
            height,
            palette,
            colorDepth
          );
          encodeColorTable(stream, palette);
          if (repeat >= 0) {
            encodeNetscapeExt(stream, repeat);
          }
        }
        const delayTime = Math.round(delay / 10);
        encodeGraphicControlExt(
          stream,
          dispose,
          delayTime,
          transparent,
          transparentIndex
        );
        const useLocalColorTable = Boolean(palette) && !first;
        encodeImageDescriptor(
          stream,
          width,
          height,
          useLocalColorTable ? palette : null
        );
        if (useLocalColorTable) encodeColorTable(stream, palette);
        encodePixels(
          stream,
          index,
          width,
          height,
          colorDepth,
          accum,
          htab,
          codetab
        );
      }
    };
    function writeHeader() {
      writeUTFBytes(stream, "GIF89a");
    }
  }
  function encodeGraphicControlExt(stream, dispose, delay, transparent, transparentIndex) {
    stream.writeByte(33);
    stream.writeByte(249);
    stream.writeByte(4);
    if (transparentIndex < 0) {
      transparentIndex = 0;
      transparent = false;
    }
    var transp, disp;
    if (!transparent) {
      transp = 0;
      disp = 0;
    } else {
      transp = 1;
      disp = 2;
    }
    if (dispose >= 0) {
      disp = dispose & 7;
    }
    disp <<= 2;
    const userInput = 0;
    stream.writeByte(
      0 | // 1:3 reserved
      disp | // 4:6 disposal
      userInput | // 7 user input - 0 = none
      transp
      // 8 transparency flag
    );
    writeUInt16(stream, delay);
    stream.writeByte(transparentIndex || 0);
    stream.writeByte(0);
  }
  function encodeLogicalScreenDescriptor(stream, width, height, palette, colorDepth = 8) {
    const globalColorTableFlag = 1;
    const sortFlag = 0;
    const globalColorTableSize = colorTableSize(palette.length) - 1;
    const fields = globalColorTableFlag << 7 | colorDepth - 1 << 4 | sortFlag << 3 | globalColorTableSize;
    const backgroundColorIndex = 0;
    const pixelAspectRatio = 0;
    writeUInt16(stream, width);
    writeUInt16(stream, height);
    stream.writeBytes([fields, backgroundColorIndex, pixelAspectRatio]);
  }
  function encodeNetscapeExt(stream, repeat) {
    stream.writeByte(33);
    stream.writeByte(255);
    stream.writeByte(11);
    writeUTFBytes(stream, "NETSCAPE2.0");
    stream.writeByte(3);
    stream.writeByte(1);
    writeUInt16(stream, repeat);
    stream.writeByte(0);
  }
  function encodeColorTable(stream, palette) {
    const colorTableLength = 1 << colorTableSize(palette.length);
    for (let i = 0; i < colorTableLength; i++) {
      let color = [0, 0, 0];
      if (i < palette.length) {
        color = palette[i];
      }
      stream.writeByte(color[0]);
      stream.writeByte(color[1]);
      stream.writeByte(color[2]);
    }
  }
  function encodeImageDescriptor(stream, width, height, localPalette) {
    stream.writeByte(44);
    writeUInt16(stream, 0);
    writeUInt16(stream, 0);
    writeUInt16(stream, width);
    writeUInt16(stream, height);
    if (localPalette) {
      const interlace = 0;
      const sorted = 0;
      const palSize = colorTableSize(localPalette.length) - 1;
      stream.writeByte(
        128 | // 1 local color table 1=yes
        interlace | // 2 interlace - 0=no
        sorted | // 3 sorted - 0=no
        0 | // 4-5 reserved
        palSize
        // 6-8 size of color table
      );
    } else {
      stream.writeByte(0);
    }
  }
  function encodePixels(stream, index, width, height, colorDepth = 8, accum, htab, codetab) {
    lzwEncode_default(width, height, index, colorDepth, stream, accum, htab, codetab);
  }
  function writeUInt16(stream, short) {
    stream.writeByte(short & 255);
    stream.writeByte(short >> 8 & 255);
  }
  function writeUTFBytes(stream, text) {
    for (var i = 0; i < text.length; i++) {
      stream.writeByte(text.charCodeAt(i));
    }
  }
  function colorTableSize(length) {
    return Math.max(Math.ceil(Math.log2(length)), 1);
  }
  var src_default = GIFEncoder;
  return __toCommonJS(src_exports);
})();

/* eslint-enable */

(() => {
  'use strict';
  if (document.getElementById('kgif-host')) return;
  const VERSION = '0.1.6';

  // 面板在 Shadow DOM 里，网站的快捷键监听看到的事件目标是宿主 div 而不是表单控件，会拦截按键和粘贴。
  // 脚本在 document-start 运行，这里的监听排在网站之前；stopImmediatePropagation 不影响浏览器默认的输入行为。
  let uiRoot = null;
  for (const t of ['keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'copy', 'cut', 'paste', 'compositionstart', 'compositionupdate', 'compositionend']) {
    window.addEventListener(t, (e) => {
      const el = e.composedPath()[0];
      if (uiRoot && el instanceof Element && el.getRootNode() === uiRoot && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
        e.stopImmediatePropagation();
      }
    }, true);
  }

  /* ---------- 设置与键值存储 ---------- */
  const DEFAULTS = {
    nextSelector: '',
    captureDelay: 400,
    frameDelay: 500,
    lastFrameDelay: 1500,
    scale: 100,
    region: null,
    theme: 'dark',
    fabBottom: 88,
    hideWatermark: true,
  };
  const kv = {
    get(k, d) {
      try {
        if (typeof GM_getValue === 'function') return GM_getValue(k, d);
        const raw = localStorage.getItem('kgif:' + k);
        return raw == null ? d : JSON.parse(raw);
      } catch { return d; }
    },
    set(k, v) {
      try {
        if (typeof GM_setValue === 'function') GM_setValue(k, v);
        else localStorage.setItem('kgif:' + k, JSON.stringify(v));
      } catch { /* ignore quota */ }
    },
  };
  const saved0 = kv.get('settings', {});
  let settings = Object.fromEntries(Object.entries(DEFAULTS).map(([k, d]) => [k, saved0[k] ?? d]));

  /* ---------- 隐藏回放水印（页面级 CSS，需放在宿主元素之外） ---------- */
  const watermarkStyle = document.createElement('style');
  watermarkStyle.id = 'kgif-hide-watermark';
  document.documentElement.append(watermarkStyle);
  const applyHideWatermark = () => {
    watermarkStyle.textContent = settings.hideWatermark ? '.rb-watermark__stack{display:none!important}' : '';
  };
  applyHideWatermark();

  /* ---------- IndexedDB：projects / shots ---------- */
  const dbp = new Promise((res, rej) => {
    const r = indexedDB.open('kgif', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('projects')) {
        d.createObjectStore('projects', { keyPath: 'id', autoIncrement: true });
      }
      if (!d.objectStoreNames.contains('shots')) {
        d.createObjectStore('shots', { keyPath: 'id', autoIncrement: true })
          .createIndex('byProject', 'projectId');
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const req = (r) => new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const txDone = (t) => new Promise((res, rej) => {
    t.oncomplete = () => res();
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('IndexedDB 事务被中止'));
  });
  const os = async (name, mode = 'readonly') => (await dbp).transaction(name, mode).objectStore(name);

  // 只把缩略图和元数据留在内存，原图 blob 按需读取，避免几十张高清 PNG 常驻内存
  const toMeta = (rec) => ({
    id: rec.id,
    projectId: rec.projectId,
    createdAt: rec.createdAt,
    w: rec.w,
    h: rec.h,
    size: (rec.blob?.size || 0) + (rec.thumb?.size || 0),
    thumb: rec.thumb,
  });

  const db = {
    async projects() { return req((await os('projects')).getAll()); },
    async addProject(name) {
      const rec = { name, createdAt: Date.now() };
      const t = (await dbp).transaction('projects', 'readwrite');
      const r = t.objectStore('projects').add(rec);
      await txDone(t);
      rec.id = r.result;
      return rec;
    },
    async renameProject(p) {
      const t = (await dbp).transaction('projects', 'readwrite');
      t.objectStore('projects').put(p);
      return txDone(t);
    },
    // 在同一事务的 cursor.onsuccess 内同步发起 delete，彻底避免 await 导致事务提前提交而删不干净
    async deleteProject(id) {
      const t = (await dbp).transaction(['projects', 'shots'], 'readwrite');
      const shotsStore = t.objectStore('shots');
      const curReq = shotsStore.index('byProject').openKeyCursor(IDBKeyRange.only(id));
      curReq.onsuccess = () => {
        const c = curReq.result;
        if (c) {
          shotsStore.delete(c.primaryKey);
          c.continue();
        }
      };
      t.objectStore('projects').delete(id);
      return txDone(t);
    },
    async shotsMeta(pid) {
      const t = (await dbp).transaction('shots', 'readonly');
      const idx = t.objectStore('shots').index('byProject');
      const list = [];
      await new Promise((res, rej) => {
        const c = idx.openCursor(IDBKeyRange.only(pid));
        c.onsuccess = () => {
          const cur = c.result;
          if (!cur) return res();
          list.push(toMeta(cur.value));
          cur.continue();
        };
        c.onerror = () => rej(c.error);
      });
      return list;
    },
    async getShot(id) {
      return req((await os('shots')).get(id));
    },
    async addShot(rec) {
      const t = (await dbp).transaction('shots', 'readwrite');
      const r = t.objectStore('shots').add(rec);
      await txDone(t);
      return r.result;
    },
    async deleteShot(id) {
      const t = (await dbp).transaction('shots', 'readwrite');
      t.objectStore('shots').delete(id);
      return txDone(t);
    },
    async deleteShots(ids) {
      if (!ids.length) return;
      const t = (await dbp).transaction('shots', 'readwrite');
      const store = t.objectStore('shots');
      for (const id of ids) store.delete(id);
      return txDone(t);
    },
    async clearProjectShots(pid) {
      const t = (await dbp).transaction('shots', 'readwrite');
      const store = t.objectStore('shots');
      const curReq = store.index('byProject').openKeyCursor(IDBKeyRange.only(pid));
      curReq.onsuccess = () => {
        const c = curReq.result;
        if (c) {
          store.delete(c.primaryKey);
          c.continue();
        }
      };
      return txDone(t);
    },
    // 统计各项目张数与真实存储体积，同时检测无归属的孤儿截图
    async stats(validProjectIds) {
      const valid = new Set(validProjectIds);
      const byProject = new Map();
      let totalBytes = 0;
      let totalShots = 0;
      const orphanIds = [];
      let orphanBytes = 0;
      const t = (await dbp).transaction('shots', 'readonly');
      await new Promise((res, rej) => {
        const c = t.objectStore('shots').openCursor();
        c.onsuccess = () => {
          const cur = c.result;
          if (!cur) return res();
          const v = cur.value;
          const bytes = (v.blob?.size || 0) + (v.thumb?.size || 0);
          totalBytes += bytes;
          totalShots += 1;
          if (!valid.has(v.projectId)) {
            orphanIds.push(v.id);
            orphanBytes += bytes;
          } else {
            const st = byProject.get(v.projectId) || { count: 0, bytes: 0 };
            st.count += 1;
            st.bytes += bytes;
            byProject.set(v.projectId, st);
          }
          cur.continue();
        };
        c.onerror = () => rej(c.error);
      });
      return { byProject, totalBytes, totalShots, orphanIds, orphanBytes };
    },
  };

  /* ---------- 状态与工具 ---------- */
  const state = {
    projects: [],
    projectId: null,
    shots: [], // 仅保存 meta + thumb，不含原图 blob
    selectMode: false,
    selected: new Set(),
    drawerOpen: true,
  };
  const urls = new Map();
  const thumbUrl = (s) => {
    if (!urls.has(s.id)) urls.set(s.id, URL.createObjectURL(s.thumb));
    return urls.get(s.id);
  };
  const dropUrl = (id) => {
    if (urls.has(id)) {
      URL.revokeObjectURL(urls.get(id));
      urls.delete(id);
    }
  };
  const stamp = () => {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  };
  const fmtBytes = (b) => {
    if (!b) return '0 B';
    if (b < 1024) return `${b} B`;
    if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1048576).toFixed(2)} MB`;
  };
  const fmtTime = (ts) => {
    const d = new Date(ts), p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- DOM & SVG 图标工具 ---------- */
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e) e[k] = v;
      else e.setAttribute(k, v);
    }
    e.append(...kids.flat().filter((x) => x != null && x !== false));
    return e;
  };

  const ICONS = {
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    record: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    chevL: '<polyline points="15 18 9 12 15 6"/>',
    chevR: '<polyline points="9 18 15 12 9 6"/>',
    select: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 12 2 2 4-4"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    film: '<rect x="2" y="2" width="20" height="20" rx="2.18"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
    cast: '<path d="M2 16.1A5 5 0 0 1 5.9 20M2 12.05A9 9 0 0 1 9.95 20M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/><line x1="2" y1="20" x2="2.01" y2="20"/>',
    collapse: '<polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>',
  };
  const icon = (name, size = 15) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('width', String(size));
    s.setAttribute('height', String(size));
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.innerHTML = ICONS[name] || '';
    return s;
  };

  /* ---------- 截图：屏幕捕获 + 框选区域 ---------- */
  const toBlob = (cv, type, q) => new Promise((res, rej) => {
    try { cv.toBlob((b) => (b ? res(b) : rej(new Error('生成图片失败'))), type, q); }
    catch (e) { rej(new Error('导出图片失败：' + e.message)); }
  });

  let screen = null;
  let recording = false;
  const nextFrame = (video, ms) => new Promise((res) => {
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(fin);
    setTimeout(fin, ms);
  });

  async function ensureScreen() {
    if (screen && screen.track.readyState === 'live') return screen;
    if (!navigator.mediaDevices?.getDisplayMedia) throw new Error('当前浏览器不支持屏幕捕获');
    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'browser' },
        audio: false,
        preferCurrentTab: true,
        selfBrowserSurface: 'include',
      });
    } catch (e) {
      throw new Error('屏幕捕获未授权：' + e.message);
    }
    const video = h('video', { muted: true, playsInline: true, srcObject: stream });
    await video.play();
    if (!video.videoWidth) await nextFrame(video, 1000);
    const track = stream.getVideoTracks()[0];
    screen = { stream, video, track };
    renderStatus();
    track.addEventListener('ended', () => {
      screen = null;
      if (recording) {
        recording = false;
        syncRecordUi();
        toast('屏幕共享已结束，自动停止录制', 'error');
      } else {
        renderStatus();
      }
    });
    return screen;
  }

  function stopScreen() {
    if (screen) {
      screen.stream.getTracks().forEach((t) => t.stop());
      screen = null;
      renderStatus();
    }
  }

  async function composeScreen(region = settings.region) {
    if (!region) throw new Error('还没框选截图区域');
    const left = region.x * innerWidth, top = region.y * innerHeight;
    const width = region.w * innerWidth, height = region.h * innerHeight;
    const rect = { left, top, width, height, right: left + width, bottom: top + height };
    if (rect.width < 2 || rect.height < 2) throw new Error('截图区域尺寸为 0');
    const { video } = await ensureScreen();
    if (Math.abs(video.videoWidth / video.videoHeight - innerWidth / innerHeight) > 0.03) {
      stopScreen();
      throw new Error('共享的不是当前标签页，请重新开始并选择“此标签页”');
    }
    // 排除选区框和不可见元素（如隐藏的 toast），避免误判遮挡造成整屏闪烁
    const over = [...app.children].filter((n) => n !== rframe && !n.hidden).some((n) => {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.right > rect.left && r.left < rect.right && r.bottom > rect.top && r.top < rect.bottom;
    });
    if (over) app.style.visibility = 'hidden';
    try {
      await nextFrame(video, over ? 300 : 150);
      if (over) await nextFrame(video, 120);
      const dpr = window.devicePixelRatio || 1;
      const k = video.videoWidth / innerWidth;
      const out = document.createElement('canvas');
      out.width = Math.round(rect.width * dpr);
      out.height = Math.round(rect.height * dpr);
      out.getContext('2d').drawImage(video, rect.left * k, rect.top * k, rect.width * k, rect.height * k, 0, 0, out.width, out.height);
      return out;
    } finally {
      app.style.visibility = '';
    }
  }

  async function encodeShot(out) {
    const tw = Math.min(360, out.width);
    const th = Math.max(1, Math.round(out.height * tw / out.width));
    const tc = document.createElement('canvas');
    tc.width = tw;
    tc.height = th;
    tc.getContext('2d').drawImage(out, 0, 0, tw, th);
    return {
      w: out.width,
      h: out.height,
      blob: await toBlob(out, 'image/png'),
      thumb: await toBlob(tc, 'image/jpeg', 0.82),
    };
  }

  let chain = Promise.resolve();
  const enqueue = (fn) => (chain = chain.catch(() => {}).then(fn));

  async function saveShot(out) {
    const cap = await encodeShot(out);
    if (!state.projectId) await createProject(`回放 ${stamp()}`);
    const rec = { projectId: state.projectId, createdAt: Date.now(), ...cap };
    rec.id = await db.addShot(rec);
    const meta = toMeta(rec);
    state.shots.push(meta);
    appendShotCell(meta, state.shots.length - 1);
    updateFooterInfo();
    return state.shots.length;
  }

  function shoot() {
    if (!settings.region) return toast('请先框选截图区域', 'error');
    return enqueue(async () => {
      try {
        const count = await saveShot(await composeScreen());
        toast(`已捕获第 #${count} 帧`);
      } catch (e) {
        toast(e.message, 'error');
      }
    });
  }

  /* ---------- 项目管理状态 ---------- */
  async function createProject(name) {
    const p = await db.addProject(name);
    state.projects.push(p);
    await loadProject(p.id);
    return p;
  }

  async function loadProject(id) {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls.clear();
    state.projectId = id;
    state.selectMode = false;
    state.selected.clear();
    kv.set('activeProjectId', id);
    state.shots = id == null ? [] : await db.shotsMeta(id);
    renderProjects();
    renderGrid();
  }

  /* ---------- 样式与主题系统 ---------- */
  const host = h('div', { id: 'kgif-host' });
  const root = host.attachShadow({ mode: 'open' });
  uiRoot = root;

  root.append(h('style', {}, `
    *{box-sizing:border-box;margin:0;padding:0}
    [hidden]{display:none!important}
    :host{all:initial}

    .app{
      --bg:#111318;
      --bg-elev:#181b22;
      --bg-subtle:#1e222b;
      --bg-hover:#262b36;
      --border:#2a2f3d;
      --border-strong:#3a4154;
      --text:#eef1f7;
      --text-2:#9ca3b5;
      --text-3:#6b7285;
      --accent:#3b82f6;
      --accent-hover:#2563eb;
      --accent-soft:rgba(59,130,246,.16);
      --danger:#ef4444;
      --danger-hover:#dc2626;
      --danger-soft:rgba(239,68,68,.15);
      --ok:#10b981;
      --ok-soft:rgba(16,185,129,.15);
      --warn:#f59e0b;
      --warn-soft:rgba(245,158,11,.15);
      --shadow:0 12px 36px rgba(0,0,0,.48);
      --shadow-sm:0 4px 14px rgba(0,0,0,.32);
      --radius:10px;
      --radius-sm:7px;
      font:13px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Microsoft YaHei",sans-serif;
      color:var(--text);
      -webkit-font-smoothing:antialiased;
    }
    .app[data-theme="light"]{
      --bg:#ffffff;
      --bg-elev:#f8f9fc;
      --bg-subtle:#f1f3f8;
      --bg-hover:#e7eaf2;
      --border:#e2e6f0;
      --border-strong:#cbd2e1;
      --text:#171a23;
      --text-2:#5b6275;
      --text-3:#8b93a7;
      --accent:#2563eb;
      --accent-hover:#1d4ed8;
      --accent-soft:rgba(37,99,235,.10);
      --danger:#dc2626;
      --danger-hover:#b91c1c;
      --danger-soft:rgba(220,38,38,.10);
      --ok:#059669;
      --ok-soft:rgba(5,150,105,.12);
      --warn:#d97706;
      --warn-soft:rgba(217,119,6,.12);
      --shadow:0 12px 36px rgba(15,23,42,.16);
      --shadow-sm:0 4px 14px rgba(15,23,42,.10);
    }

    .app.picking .drawer,.app.picking .fab-wrap,.app.picking .modal,.app.picking .rframe,.app.picking .rchip{display:none!important}

    button{
      font:inherit;
      color:var(--text);
      background:var(--bg-subtle);
      border:1px solid var(--border);
      border-radius:var(--radius-sm);
      padding:6px 10px;
      cursor:pointer;
      display:inline-flex;
      align-items:center;
      justify-content:center;
      gap:6px;
      transition:background .14s,border-color .14s,color .14s,transform .1s,box-shadow .14s;
      user-select:none;
      white-space:nowrap;
    }
    button:hover:not(:disabled){background:var(--bg-hover);border-color:var(--border-strong)}
    button:active:not(:disabled){transform:scale(.97)}
    button:disabled{opacity:.45;cursor:not-allowed}
    button.icon{padding:6px;width:30px;height:30px;background:transparent;border-color:transparent;color:var(--text-2)}
    button.icon:hover:not(:disabled){background:var(--bg-subtle);border-color:var(--border);color:var(--text)}
    button.primary{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:500}
    button.primary:hover:not(:disabled){background:var(--accent-hover);border-color:var(--accent-hover)}
    button.danger{color:var(--danger);background:var(--danger-soft);border-color:transparent}
    button.danger:hover:not(:disabled){background:var(--danger);border-color:var(--danger);color:#fff}
    button.ghost{background:transparent;border-color:transparent;color:var(--text-2)}
    button.ghost:hover:not(:disabled){background:var(--bg-subtle);color:var(--text)}
    button.rec{background:var(--bg-subtle);border-color:var(--border);font-weight:500}
    button.rec .dot{color:var(--danger)}
    button.rec.on{background:var(--danger);border-color:var(--danger);color:#fff;box-shadow:0 0 0 3px var(--danger-soft)}
    button.rec.on:hover:not(:disabled){background:var(--danger-hover);border-color:var(--danger-hover)}
    button.rec.on .dot{color:#fff;animation:kgif-pulse 1.2s ease-in-out infinite}
    button.sm{padding:4px 8px;font-size:12px;border-radius:6px}

    @keyframes kgif-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}

    input,select{
      font:inherit;
      color:var(--text);
      background:var(--bg-subtle);
      border:1px solid var(--border);
      border-radius:var(--radius-sm);
      padding:6px 10px;
      outline:none;
      transition:border-color .14s,box-shadow .14s;
    }
    input:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
    select{cursor:pointer}

    /* 抽屉主体 */
    .drawer{
      position:fixed;top:12px;right:12px;bottom:12px;width:368px;max-width:calc(100vw - 24px);
      z-index:2147483646;
      background:var(--bg);
      border:1px solid var(--border);
      border-radius:14px;
      display:flex;flex-direction:column;
      box-shadow:var(--shadow);
      overflow:hidden;
      transition:transform .22s cubic-bezier(.22,1,.36,1),opacity .2s;
    }
    .drawer.closed{transform:translateX(calc(100% + 24px));opacity:0;pointer-events:none}

    .hd{
      display:flex;align-items:center;gap:6px;
      padding:10px 10px 10px 12px;
      background:var(--bg-elev);
      border-bottom:1px solid var(--border);
    }
    .brand{
      display:flex;align-items:center;gap:6px;
      font-weight:600;font-size:13px;letter-spacing:.2px;
      color:var(--text);margin-right:2px;flex:none;
    }
    .brand-dot{width:8px;height:8px;border-radius:50%;background:var(--accent)}
    .brand-dot.rec{background:var(--danger);animation:kgif-pulse 1.2s ease-in-out infinite}
    .proj-select{
      flex:1;min-width:0;height:30px;padding:0 8px;
      font-size:12.5px;font-weight:500;
      background:var(--bg-subtle);border-color:var(--border);
    }
    .hd-actions{display:flex;align-items:center;gap:2px;flex:none}

    /* 主操作栏 */
    .toolbar{
      display:grid;grid-template-columns:1fr 1fr;gap:8px;
      padding:10px 12px 8px;
      background:var(--bg);
    }
    .toolbar .wide{grid-column:1 / -1}

    /* 就绪状态检查条 */
    .checklist{
      display:flex;flex-direction:column;gap:5px;
      padding:0 12px 10px;
      border-bottom:1px solid var(--border);
    }
    .step{
      display:flex;align-items:center;justify-content:space-between;gap:8px;
      padding:6px 9px;border-radius:var(--radius-sm);
      background:var(--bg-elev);border:1px solid var(--border);
      font-size:12px;color:var(--text-2);
    }
    .step-l{display:flex;align-items:center;gap:7px;min-width:0;overflow:hidden}
    .step-l span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .step-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--warn)}
    .step.ok .step-dot{background:var(--ok)}
    .step.live .step-dot{background:var(--accent);animation:kgif-pulse 1.6s ease-in-out infinite}
    .step-btn{padding:2px 8px;font-size:11.5px;border-radius:5px;flex:none}

    /* 网格工具条（张数 + 批量选择） */
    .subbar{
      display:flex;align-items:center;justify-content:space-between;gap:6px;
      padding:7px 12px;
      background:var(--bg-elev);
      border-bottom:1px solid var(--border);
      font-size:12px;color:var(--text-2);
    }
    .subbar-r{display:flex;align-items:center;gap:4px}

    /* 截图网格 */
    .grid{
      flex:1;overflow:auto;
      padding:10px;
      display:grid;grid-template-columns:repeat(2,1fr);gap:8px;
      align-content:start;
      background:var(--bg);
    }
    .grid::-webkit-scrollbar{width:6px}
    .grid::-webkit-scrollbar-thumb{background:var(--border-strong);border-radius:3px}

    .empty{
      grid-column:1/-1;
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;
      padding:46px 16px;text-align:center;color:var(--text-3);
    }
    .empty .empty-ico{
      width:44px;height:44px;border-radius:12px;
      background:var(--bg-elev);border:1px solid var(--border);
      display:flex;align-items:center;justify-content:center;color:var(--text-2);
    }
    .empty b{color:var(--text-2);font-weight:500;font-size:13px}
    .empty p{font-size:12px;line-height:1.5;max-width:240px}

    .cell{
      position:relative;aspect-ratio:16/10;
      background:var(--bg-elev);
      border:1px solid var(--border);
      border-radius:8px;overflow:hidden;
      cursor:zoom-in;
      transition:border-color .14s,transform .14s,box-shadow .14s;
    }
    .cell:hover{border-color:var(--accent);transform:translateY(-1px);box-shadow:var(--shadow-sm)}
    .cell.sel{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}
    .cell img{width:100%;height:100%;object-fit:contain;display:block;background:#0a0c10}
    .app[data-theme="light"] .cell img{background:#eef1f6}
    .cell .idx{
      position:absolute;left:5px;top:5px;
      background:rgba(15,17,23,.78);color:#fff;
      border-radius:5px;padding:1px 6px;font-size:11px;font-weight:600;
      backdrop-filter:blur(4px);
    }
    .cell .meta{
      position:absolute;right:5px;bottom:5px;
      background:rgba(15,17,23,.72);color:#d7dce8;
      border-radius:4px;padding:1px 5px;font-size:10px;
      opacity:0;transition:opacity .14s;
      pointer-events:none;
    }
    .cell:hover .meta{opacity:1}
    .cell .del{
      position:absolute;right:5px;top:5px;
      width:24px;height:24px;padding:0;border-radius:6px;
      background:rgba(15,17,23,.78);color:#fff;border:1px solid rgba(255,255,255,.15);
      opacity:0;transition:opacity .14s,background .14s;
    }
    .cell:hover .del{opacity:1}
    .cell .del:hover{background:var(--danger);border-color:var(--danger)}
    .cell .chk{
      position:absolute;right:5px;top:5px;
      width:20px;height:20px;border-radius:6px;
      background:rgba(15,17,23,.72);border:1.5px solid rgba(255,255,255,.6);
      display:flex;align-items:center;justify-content:center;color:#fff;
    }
    .cell.sel .chk{background:var(--accent);border-color:var(--accent)}

    /* 底部栏 */
    .ft{
      display:flex;align-items:center;justify-content:space-between;gap:8px;
      padding:10px 12px;
      background:var(--bg-elev);
      border-top:1px solid var(--border);
    }
    .ft-meta{display:flex;flex-direction:column;gap:1px;min-width:0}
    .ft-meta strong{font-size:12.5px;color:var(--text);font-weight:600}
    .ft-meta span{font-size:11px;color:var(--text-3)}

    /* 悬浮胶囊 FAB */
    .fab-wrap{
      position:fixed;right:14px;z-index:2147483646;
      display:flex;align-items:center;gap:4px;
      padding:4px;border-radius:999px;
      background:var(--bg-elev);
      border:1px solid var(--border-strong);
      box-shadow:var(--shadow);
      transition:box-shadow .15s,border-color .15s;
    }
    .fab-wrap.rec{border-color:var(--danger);box-shadow:0 6px 24px rgba(239,68,68,.32)}
    .fab-main{
      border-radius:999px;padding:6px 12px;
      background:var(--accent);border-color:var(--accent);color:#fff;
      font-weight:600;font-size:12.5px;cursor:grab;
    }
    .fab-main:active{cursor:grabbing}
    .fab-wrap.rec .fab-main{background:var(--danger);border-color:var(--danger)}
    .fab-badge{
      background:rgba(255,255,255,.22);color:#fff;
      border-radius:999px;padding:0 6px;font-size:11px;line-height:17px;
    }
    .fab-shot{width:30px;height:30px;padding:0;border-radius:50%;background:var(--bg-subtle);border-color:var(--border)}

    /* 灯箱预览 */
    .lb{
      position:fixed;inset:0;z-index:2147483647;
      background:rgba(9,11,16,.88);backdrop-filter:blur(8px);
      display:flex;flex-direction:column;align-items:center;justify-content:space-between;
      padding:16px 20px;
    }
    .lb-top{
      width:100%;max-width:1100px;
      display:flex;align-items:center;justify-content:space-between;gap:12px;
      color:#eef1f7;
    }
    .lb-info{display:flex;align-items:center;gap:10px;font-size:13px}
    .lb-info small{color:#9ca3b5;font-size:12px}
    .lb-acts{display:flex;align-items:center;gap:8px}
    .lb-stage{
      flex:1;min-height:0;width:100%;
      display:flex;align-items:center;justify-content:center;position:relative;
      padding:12px 56px;
    }
    .lb-stage img{
      max-width:100%;max-height:100%;object-fit:contain;
      border-radius:8px;box-shadow:0 16px 48px rgba(0,0,0,.6);
      background:#0d1017;
    }
    .lb-nav{
      position:absolute;top:50%;transform:translateY(-50%);
      width:40px;height:40px;border-radius:50%;padding:0;
      background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.16);color:#fff;
    }
    .lb-nav:hover:not(:disabled){background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.32)}
    .lb-strip{
      display:flex;gap:6px;max-width:92vw;overflow-x:auto;
      padding:6px 8px;border-radius:10px;
      background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);
    }
    .lb-strip img{
      width:54px;height:36px;object-fit:cover;border-radius:5px;
      cursor:pointer;opacity:.55;border:2px solid transparent;flex:none;
      transition:opacity .12s,border-color .12s,transform .12s;
    }
    .lb-strip img:hover{opacity:.9}
    .lb-strip img.cur{opacity:1;border-color:#3b82f6;transform:scale(1.05)}

    /* 弹窗 */
    .modal{
      position:fixed;inset:0;z-index:2147483647;
      background:rgba(9,11,16,.62);backdrop-filter:blur(4px);
      display:flex;align-items:center;justify-content:center;padding:16px;
    }
    .dlg{
      width:min(520px,96vw);max-height:88vh;overflow:auto;
      background:var(--bg);border:1px solid var(--border-strong);
      border-radius:14px;padding:18px;box-shadow:var(--shadow);
      display:flex;flex-direction:column;gap:12px;
    }
    .dlg-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .dlg h3{font-size:15px;font-weight:600;color:var(--text)}
    .dlg-sub{font-size:12px;color:var(--text-2);margin-top:-6px}
    .row{display:flex;gap:8px;align-items:center}
    .row>label{width:116px;flex:none;color:var(--text-2);font-size:12.5px}
    .row input[type=text]{flex:1;min-width:0}
    .row input[type=number]{width:104px}
    .row input[type=checkbox]{width:15px;height:15px;flex:none;accent-color:var(--accent);cursor:pointer}
    .row .unit{font-size:12px;color:var(--text-3)}
    .hint{color:var(--text-3);font-size:12px;line-height:1.45;margin-top:-4px}
    .actions{display:flex;gap:8px;justify-content:flex-end;margin-top:4px;padding-top:10px;border-top:1px solid var(--border)}

    /* 项目管理列表 */
    .stat-banner{
      display:flex;align-items:center;justify-content:space-between;gap:8px;
      padding:9px 12px;border-radius:var(--radius-sm);
      background:var(--bg-elev);border:1px solid var(--border);
      font-size:12px;color:var(--text-2);
    }
    .stat-banner strong{color:var(--text)}
    .proj-list{display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow:auto}
    .proj{
      display:flex;gap:8px;align-items:center;
      padding:9px 10px;border:1px solid var(--border);border-radius:9px;
      background:var(--bg-elev);transition:border-color .14s;
    }
    .proj.cur{border-color:var(--accent);background:var(--accent-soft)}
    .proj .nm{flex:1;min-width:0}
    .proj .nm .title{font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .proj .nm small{display:block;color:var(--text-2);font-size:11.5px;margin-top:2px}
    .proj-edit{display:flex;gap:6px;align-items:center;flex:1}
    .proj-edit input{flex:1;min-width:0;padding:4px 8px}

    /* 导出预览与进度 */
    .prog-wrap{display:flex;flex-direction:column;gap:6px}
    .prog-track{height:7px;border-radius:999px;background:var(--bg-subtle);overflow:hidden;border:1px solid var(--border)}
    .prog-fill{height:100%;width:0;background:linear-gradient(90deg,#3b82f6,#60a5fa);transition:width .12s}
    .prog-txt{display:flex;justify-content:space-between;font-size:12px;color:var(--text-2)}
    .prev-box{
      border:1px solid var(--border);border-radius:10px;overflow:hidden;
      background:#0a0c10;display:flex;align-items:center;justify-content:center;
      max-height:42vh;
    }
    .prev-box img{display:block;max-width:100%;max-height:42vh;object-fit:contain}

    /* Toast */
    .toast{
      position:fixed;left:50%;bottom:28px;transform:translateX(-50%) translateY(8px);
      z-index:2147483647;
      background:var(--bg-elev);color:var(--text);
      border:1px solid var(--border-strong);box-shadow:var(--shadow);
      border-radius:999px;padding:8px 16px;font-size:12.5px;font-weight:500;
      opacity:0;pointer-events:none;transition:opacity .16s,transform .16s;
      max-width:80vw;display:flex;align-items:center;gap:8px;
    }
    .toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
    .toast.error{background:#2a1215;border-color:rgba(239,68,68,.55);color:#fecaca}
    .app[data-theme="light"] .toast.error{background:#fef2f2;border-color:#fca5a5;color:#b91c1c}

    /* 元素拾取与框选 */
    .pickbar{
      position:fixed;top:14px;left:50%;transform:translateX(-50%);
      z-index:2147483647;background:#181b22;color:#eef1f7;
      border:1px solid #3b82f6;box-shadow:0 8px 28px rgba(0,0,0,.45);
      border-radius:10px;padding:9px 14px;max-width:90vw;
      pointer-events:none;word-break:break-all;font-size:12.5px;
    }
    .hl{position:fixed;z-index:2147483646;border:2px solid #f59e0b;background:rgba(245,158,11,.2);border-radius:4px;pointer-events:none}
    .rgn{position:fixed;inset:0;z-index:2147483646;cursor:crosshair;touch-action:none;background:rgba(0,0,0,.22)}
    .rbox{position:absolute;border:2px solid #3b82f6;box-shadow:0 0 0 99999px rgba(0,0,0,.48);cursor:move}
    .rbox-dim{
      position:absolute;left:0;top:-26px;
      background:#181b22;color:#eef1f7;border:1px solid #3b82f6;
      border-radius:5px;padding:2px 7px;font-size:11px;font-weight:600;white-space:nowrap;
      pointer-events:none;
    }
    .rh{position:absolute;width:10px;height:10px;background:#fff;border:2px solid #3b82f6;border-radius:3px}
    .rh.nw{left:-6px;top:-6px;cursor:nwse-resize} .rh.n{left:calc(50% - 5px);top:-6px;cursor:ns-resize}
    .rh.ne{right:-6px;top:-6px;cursor:nesw-resize} .rh.e{right:-6px;top:calc(50% - 5px);cursor:ew-resize}
    .rh.se{right:-6px;bottom:-6px;cursor:nwse-resize} .rh.s{left:calc(50% - 5px);bottom:-6px;cursor:ns-resize}
    .rh.sw{left:-6px;bottom:-6px;cursor:nesw-resize} .rh.w{left:-6px;top:calc(50% - 5px);cursor:ew-resize}
    .rbar{
      position:fixed;top:14px;left:50%;transform:translateX(-50%);
      z-index:2147483647;display:flex;gap:8px;align-items:center;
      background:#181b22;color:#eef1f7;border:1px solid #3a4154;
      border-radius:10px;padding:7px 10px 7px 14px;box-shadow:0 10px 30px rgba(0,0,0,.5);
      font-size:12.5px;
    }
    .rbar .dim{color:#93c5fd;font-weight:600;font-variant-numeric:tabular-nums}
    .rbar button{background:#262b36;color:#eef1f7;border-color:#3a4154;padding:4px 10px;font-size:12px}
    .rbar button.ok{background:#10b981;color:#fff;border-color:#10b981}
    .rframe{
      position:fixed;z-index:2147483645;
      border:2px dashed rgba(59,130,246,.85);border-radius:4px;pointer-events:none;
    }
    .rframe.rec{border-color:rgba(239,68,68,.92)}
    .rchip{
      position:fixed;z-index:2147483645;
      display:flex;gap:6px;align-items:center;white-space:nowrap;
      background:rgba(24,27,34,.92);color:#eef1f7;
      border:1px solid rgba(59,130,246,.65);backdrop-filter:blur(6px);
      border-radius:8px;padding:4px 6px 4px 10px;font-size:12px;
      box-shadow:0 4px 16px rgba(0,0,0,.35);
    }
    .rchip.rec{border-color:rgba(239,68,68,.85)}
    .rchip.warn{border-color:rgba(245,158,11,.8)}
    .rchip .rdot{width:7px;height:7px;border-radius:50%;background:#3b82f6}
    .rchip.rec .rdot{background:#ef4444;animation:kgif-pulse 1.2s ease-in-out infinite}
    .rchip.warn .rdot{background:#f59e0b}
    .rchip button{padding:2px 8px;font-size:11.5px;background:#262b36;color:#eef1f7;border-color:#3a4154;border-radius:5px}
  `));

  const app = h('div', { class: 'app', 'data-theme': settings.theme });
  root.append(app);

  /* ---------- UI 结构 ---------- */
  const brandDot = h('span', { class: 'brand-dot' });
  const projSel = h('select', { class: 'proj-select', title: '切换项目', onchange: () => loadProject(Number(projSel.value)) });
  const btnTheme = h('button', { class: 'icon', title: '切换明暗主题', onclick: toggleTheme });
  const renderThemeIcon = () => {
    btnTheme.replaceChildren(icon(settings.theme === 'dark' ? 'sun' : 'moon', 15));
    app.setAttribute('data-theme', settings.theme);
  };
  function toggleTheme() {
    saveSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
    renderThemeIcon();
  }

  const btnShoot = h('button', { class: 'primary', onclick: shoot }, icon('camera', 15), '截图 Alt+S');
  const btnRec = h('button', { class: 'rec', onclick: toggleRecording });
  const checklist = h('div', { class: 'checklist' });
  const subbarLeft = h('span');
  const subbarRight = h('div', { class: 'subbar-r' });
  const subbar = h('div', { class: 'subbar' }, subbarLeft, subbarRight);
  const grid = h('div', { class: 'grid' });
  const ftTitle = h('strong');
  const ftSub = h('span');
  const btnExport = h('button', { class: 'primary', onclick: openExportModal }, icon('film', 15), '导出 GIF');

  const drawer = h('aside', { class: 'drawer' },
    h('header', { class: 'hd' },
      h('div', { class: 'brand' }, brandDot, 'K-GIF'),
      projSel,
      h('div', { class: 'hd-actions' },
        h('button', { class: 'icon', title: '新建项目', onclick: openNewProjectModal }, icon('plus', 15)),
        h('button', { class: 'icon', title: '项目管理与存储', onclick: openProjectManager }, icon('folder', 15)),
        btnTheme,
        h('button', { class: 'icon', title: '参数设置', onclick: () => openSettings() }, icon('settings', 15)),
        h('button', { class: 'icon', title: '收起面板', onclick: () => setOpen(false) }, icon('collapse', 15)))),
    h('div', { class: 'toolbar' }, btnShoot, btnRec),
    checklist,
    subbar,
    grid,
    h('footer', { class: 'ft' },
      h('div', { class: 'ft-meta' }, ftTitle, ftSub),
      btnExport));

  // 可上下拖拽的悬浮胶囊 FAB
  const fabBadge = h('span', { class: 'fab-badge' }, '0');
  const fabMain = h('button', { class: 'fab-main', title: '点击展开，上下拖动可调整位置' }, icon('film', 14), 'K-GIF', fabBadge);
  const fabShot = h('button', { class: 'fab-shot', title: '快捷截图 (Alt+S)', onclick: shoot }, icon('camera', 14));
  const fabWrap = h('div', { class: 'fab-wrap', style: { bottom: clamp(settings.fabBottom, 16, innerHeight - 60) + 'px' } }, fabMain, fabShot);
  (() => {
    let drag = null;
    fabMain.addEventListener('pointerdown', (e) => {
      fabMain.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, startBottom: parseFloat(fabWrap.style.bottom) || 88, moved: false };
    });
    fabMain.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = drag.y - e.clientY;
      if (Math.abs(dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      const nb = clamp(drag.startBottom + dy, 16, innerHeight - 60);
      fabWrap.style.bottom = nb + 'px';
    });
    fabMain.addEventListener('pointerup', () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (moved) saveSettings({ fabBottom: Math.round(parseFloat(fabWrap.style.bottom) || 88) });
      else setOpen(true);
    });
  })();

  const toastEl = h('div', { class: 'toast' });
  const pickbar = h('div', { class: 'pickbar', hidden: true });
  const hl = h('div', { class: 'hl', hidden: true });
  const modalHost = h('div');
  const rframe = h('div', { class: 'rframe', hidden: true });
  const rchip = h('div', { class: 'rchip', hidden: true });
  app.append(rframe, drawer, fabWrap, rchip, toastEl, pickbar, hl, modalHost);

  renderThemeIcon();

  function syncRecordUi() {
    btnRec.replaceChildren(
      h('span', { class: 'dot' }, icon(recording ? 'stop' : 'record', 13)),
      recording ? '停止录制' : '自动录制'
    );
    btnRec.classList.toggle('on', recording);
    brandDot.classList.toggle('rec', recording);
    fabWrap.classList.toggle('rec', recording);
    renderStatus();
    renderRegion();
  }

  async function toggleRecording() {
    if (!recording) {
      if (!settings.nextSelector) return toast('请先点选“下一根”按钮', 'error');
      if (!settings.region) return toast('请先框选截图区域', 'error');
      try { await ensureScreen(); } catch (e) { return toast(e.message, 'error'); }
    } else {
      stopScreen();
    }
    recording = !recording;
    syncRecordUi();
    toast(recording ? '已开始录制：点击“下一根”将自动截图' : '已停止录制');
  }

  function setOpen(v) {
    state.drawerOpen = v;
    drawer.classList.toggle('closed', !v);
    fabWrap.hidden = v;
    kv.set('drawerOpen', v);
    renderRegion();
  }

  let toastTimer;
  function toast(msg, kind = '') {
    toastEl.textContent = msg;
    toastEl.className = 'toast show ' + kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.className = 'toast'; }, kind === 'error' ? 4000 : 2000);
  }

  function saveSettings(patch) {
    settings = { ...settings, ...patch };
    kv.set('settings', settings);
  }

  /* ---------- 就绪状态条 ---------- */
  function renderStatus() {
    const r = regionPx();
    const hasRegion = !!r;
    const hasNext = !!settings.nextSelector;
    const hasScreen = !!(screen && screen.track.readyState === 'live');
    const items = [
      h('div', { class: 'step' + (hasRegion ? ' ok' : '') },
        h('div', { class: 'step-l' },
          h('i', { class: 'step-dot' }),
          h('span', {}, hasRegion ? `截图区域 ${Math.round(r.w)}×${Math.round(r.h)}` : '未框选截图区域')),
        h('button', { class: 'step-btn', onclick: () => startEdit() }, hasRegion ? '调整' : '框选')),
      h('div', { class: 'step' + (hasNext ? ' ok' : '') },
        h('div', { class: 'step-l', title: settings.nextSelector || '' },
          h('i', { class: 'step-dot' }),
          h('span', {}, hasNext ? `下一根：${settings.nextSelector}` : '未绑定“下一根”按钮')),
        h('button', { class: 'step-btn', onclick: () => startPick({ ...settings }, true) }, hasNext ? '重选' : '点选')),
    ];
    if (hasScreen) {
      items.push(
        h('div', { class: 'step live' },
          h('div', { class: 'step-l' },
            h('i', { class: 'step-dot' }),
            h('span', {}, recording ? '正在共享标签页（录制中）' : '标签页屏幕共享保持中')),
          h('button', {
            class: 'step-btn danger',
            onclick: () => {
              if (recording) toggleRecording();
              else { stopScreen(); toast('已断开屏幕共享'); }
            },
          }, '断开'))
      );
    }
    checklist.replaceChildren(...items);
  }

  /* ---------- 项目下拉与截图网格 ---------- */
  function renderProjects() {
    projSel.replaceChildren(
      ...(state.projects.length
        ? state.projects.map((p) => h('option', { value: p.id, selected: p.id === state.projectId }, p.name))
        : [h('option', { value: '' }, '未建项目（首次截图自动创建）')])
    );
  }

  function makeCell(s, i) {
    const isSel = state.selected.has(s.id);
    const cell = h('div', {
      class: 'cell' + (isSel ? ' sel' : ''),
      'data-id': s.id,
      onclick: () => {
        if (state.selectMode) toggleSelectShot(s.id);
        else openLightboxById(s.id);
      },
    },
      h('img', { src: thumbUrl(s), loading: 'lazy' }),
      h('span', { class: 'idx' }, `#${i + 1}`),
      h('span', { class: 'meta' }, `${s.w}×${s.h}`),
      state.selectMode
        ? h('span', { class: 'chk' }, isSel ? icon('check', 13) : null)
        : h('button', {
            class: 'del',
            title: '删除此帧',
            onclick: (e) => { e.stopPropagation(); removeShotById(s.id); },
          }, icon('trash', 13)));
    return cell;
  }

  function renderSubbar() {
    const n = state.shots.length;
    if (!state.selectMode) {
      subbarLeft.textContent = n ? `共 ${n} 帧 · 点击预览` : '暂无帧';
      subbarRight.replaceChildren(
        ...(n ? [
          h('button', { class: 'sm ghost', onclick: () => { state.selectMode = true; state.selected.clear(); renderGrid(); } }, icon('select', 13), '批量管理'),
        ] : [])
      );
    } else {
      const selN = state.selected.size;
      subbarLeft.textContent = `已选 ${selN} / ${n} 帧`;
      subbarRight.replaceChildren(
        h('button', {
          class: 'sm ghost',
          onclick: () => {
            if (selN === n) state.selected.clear();
            else state.shots.forEach((s) => state.selected.add(s.id));
            renderGrid();
          },
        }, selN === n ? '取消全选' : '全选'),
        h('button', {
          class: 'sm danger',
          disabled: !selN,
          onclick: () => confirmAction(`删除选中的 ${selN} 张截图？`, '删除后将从 IndexedDB 彻底移除，不可恢复。', deleteSelectedShots),
        }, `删除(${selN})`),
        h('button', {
          class: 'sm',
          onclick: () => { state.selectMode = false; state.selected.clear(); renderGrid(); },
        }, '完成')
      );
    }
  }

  function updateFooterInfo() {
    const n = state.shots.length;
    const totalBytes = state.shots.reduce((sum, s) => sum + (s.size || 0), 0);
    ftTitle.textContent = `${n} 帧 · ${fmtBytes(totalBytes)}`;
    ftSub.textContent = `v${VERSION} · ${settings.frameDelay}ms/帧`;
    fabBadge.textContent = String(n);
    btnExport.disabled = !n || exporting;
    renderSubbar();
  }

  function appendShotCell(s, index) {
    if (state.shots.length === 1) {
      grid.replaceChildren(makeCell(s, 0));
    } else {
      grid.append(makeCell(s, index));
    }
    grid.scrollTop = grid.scrollHeight;
  }

  function renderGrid(scrollEnd = false) {
    if (state.shots.length) {
      grid.replaceChildren(...state.shots.map((s, i) => makeCell(s, i)));
    } else {
      grid.replaceChildren(
        h('div', { class: 'empty' },
          h('div', { class: 'empty-ico' }, icon('camera', 20)),
          h('b', {}, '还没有捕获任何 K 线帧'),
          h('p', {}, '先框选区域与“下一根”按钮，点自动录制或按 Alt+S 手动截图'))
      );
    }
    updateFooterInfo();
    if (scrollEnd) grid.scrollTop = grid.scrollHeight;
  }

  function toggleSelectShot(id) {
    if (state.selected.has(id)) state.selected.delete(id);
    else state.selected.add(id);
    const cell = grid.querySelector(`.cell[data-id="${id}"]`);
    if (cell) {
      const idx = state.shots.findIndex((s) => s.id === id);
      if (idx >= 0) cell.replaceWith(makeCell(state.shots[idx], idx));
    }
    renderSubbar();
  }

  async function removeShotById(id) {
    if (exporting) return toast('正在导出 GIF，请稍后再删除', 'error');
    const i = state.shots.findIndex((s) => s.id === id);
    if (i < 0) return;
    await db.deleteShot(id);
    dropUrl(id);
    state.selected.delete(id);
    state.shots.splice(i, 1);
    renderGrid();
  }

  async function deleteSelectedShots() {
    if (exporting) return toast('正在导出 GIF，请稍后再删除', 'error');
    const ids = [...state.selected];
    if (!ids.length) return;
    await db.deleteShots(ids);
    const idSet = new Set(ids);
    for (const id of ids) dropUrl(id);
    state.shots = state.shots.filter((s) => !idSet.has(s.id));
    state.selected.clear();
    if (!state.shots.length) state.selectMode = false;
    renderGrid();
    toast(`已彻底删除 ${ids.length} 张截图`);
  }

  /* ---------- 灯箱预览（按需读取原图 + 底部缩略图条） ---------- */
  let lb = null;
  function openLightboxById(id) {
    const i = state.shots.findIndex((s) => s.id === id);
    if (i >= 0) openLightbox(i);
  }

  function openLightbox(i) {
    closeLightbox();
    let idx = i;
    let url = null;
    let loadSeq = 0;

    const img = h('img');
    const counter = h('strong');
    const metaEl = h('small');
    const strip = h('div', { class: 'lb-strip' });

    const renderStrip = () => {
      strip.replaceChildren(...state.shots.map((s, j) => h('img', {
        src: thumbUrl(s),
        class: j === idx ? 'cur' : '',
        onclick: () => { idx = j; show(); },
      })));
      const curThumb = strip.children[idx];
      if (curThumb) curThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    };

    const show = async () => {
      const seq = ++loadSeq;
      const meta = state.shots[idx];
      if (!meta) return closeLightbox();
      counter.textContent = `第 ${idx + 1} / ${state.shots.length} 帧`;
      metaEl.textContent = `${meta.w}×${meta.h} · ${fmtBytes(meta.size)} · ${fmtTime(meta.createdAt)}`;
      renderStrip();
      // 先显示缩略图占位，异步读出原图 PNG 替换，切换丝滑无黑屏
      img.src = thumbUrl(meta);
      const full = await db.getShot(meta.id);
      if (seq !== loadSeq || !lb) return;
      if (url) URL.revokeObjectURL(url);
      if (full?.blob) {
        url = URL.createObjectURL(full.blob);
        img.src = url;
      }
    };

    const go = (d) => {
      if (!state.shots.length) return;
      idx = (idx + d + state.shots.length) % state.shots.length;
      show();
    };
    const del = async () => {
      const cur = state.shots[idx];
      if (!cur) return;
      await removeShotById(cur.id);
      if (!state.shots.length) return closeLightbox();
      idx = Math.min(idx, state.shots.length - 1);
      show();
    };

    const el = h('div', { class: 'lb', onclick: (e) => { if (e.target === el) closeLightbox(); } },
      h('div', { class: 'lb-top' },
        h('div', { class: 'lb-info' }, counter, metaEl),
        h('div', { class: 'lb-acts' },
          h('button', { class: 'sm danger', onclick: del }, icon('trash', 14), '删除'),
          h('button', { class: 'sm', onclick: closeLightbox }, icon('close', 14), '关闭'))),
      h('div', { class: 'lb-stage', onclick: (e) => { if (e.target === e.currentTarget) closeLightbox(); } },
        h('button', { class: 'lb-nav', style: { left: '10px' }, title: '上一帧 (←)', onclick: () => go(-1) }, icon('chevL', 20)),
        img,
        h('button', { class: 'lb-nav', style: { right: '10px' }, title: '下一帧 (→)', onclick: () => go(1) }, icon('chevR', 20))),
      strip);

    const onKey = (e) => {
      const k = e.key;
      if (!['Escape', 'ArrowLeft', 'ArrowRight', 'Delete', 'Backspace'].includes(k)) return;
      e.preventDefault();
      e.stopPropagation();
      if (k === 'Escape') closeLightbox();
      else if (k === 'ArrowLeft') go(-1);
      else if (k === 'ArrowRight') go(1);
      else del();
    };
    window.addEventListener('keydown', onKey, true);
    lb = {
      el,
      close() {
        window.removeEventListener('keydown', onKey, true);
        if (url) URL.revokeObjectURL(url);
        el.remove();
      },
    };
    app.append(el);
    show();
  }

  function closeLightbox() {
    if (lb) { lb.close(); lb = null; }
  }

  /* ---------- 通用弹窗系统（无原生 prompt/confirm） ---------- */
  let modalCleanup = null;
  const closeModal = () => {
    if (modalCleanup) { modalCleanup(); modalCleanup = null; }
    modalHost.replaceChildren();
  };
  const showModal = (kids, onCleanup) => {
    closeModal();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); }
    };
    window.addEventListener('keydown', onKey, true);
    modalCleanup = () => {
      window.removeEventListener('keydown', onKey, true);
      if (onCleanup) onCleanup();
    };
    const mask = h('div', { class: 'modal', onclick: (e) => { if (e.target === mask) closeModal(); } },
      h('div', { class: 'dlg' }, ...kids));
    modalHost.replaceChildren(mask);
  };

  function confirmAction(title, desc, onConfirm) {
    showModal([
      h('div', { class: 'dlg-hd' }, h('h3', {}, title), h('button', { class: 'icon', onclick: closeModal }, icon('close', 16))),
      h('div', { class: 'hint' }, desc),
      h('div', { class: 'actions' },
        h('button', { onclick: closeModal }, '取消'),
        h('button', { class: 'danger', onclick: async () => { closeModal(); await onConfirm(); } }, '确认删除')),
    ]);
  }

  function openNewProjectModal(returnToManager = false) {
    const inp = h('input', { type: 'text', value: `项目 ${state.projects.length + 1}`, placeholder: '输入项目名称' });
    const submit = async () => {
      const name = inp.value.trim();
      if (!name) return toast('项目名称不能为空', 'error');
      await createProject(name);
      toast(`已创建项目「${name}」`);
      if (returnToManager) openProjectManager();
      else closeModal();
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    showModal([
      h('div', { class: 'dlg-hd' }, h('h3', {}, '新建项目'), h('button', { class: 'icon', onclick: closeModal }, icon('close', 16))),
      h('div', { class: 'row' }, h('label', {}, '项目名称'), inp),
      h('div', { class: 'actions' },
        h('button', { onclick: returnToManager ? openProjectManager : closeModal }, '取消'),
        h('button', { class: 'primary', onclick: submit }, '创建')),
    ]);
    setTimeout(() => { inp.focus(); inp.select(); }, 20);
  }

  /* ---------- 项目管理与存储统计 ---------- */
  async function openProjectManager(editingId = null) {
    const st = await db.stats(state.projects.map((p) => p.id));
    const rows = state.projects.map((p) => {
      const info = st.byProject.get(p.id) || { count: 0, bytes: 0 };
      const isCur = p.id === state.projectId;
      if (editingId === p.id) {
        const inp = h('input', { type: 'text', value: p.name });
        const save = async () => {
          const name = inp.value.trim();
          if (!name) return toast('名称不能为空', 'error');
          p.name = name;
          await db.renameProject(p);
          renderProjects();
          openProjectManager();
        };
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); save(); }
          else if (e.key === 'Escape') { e.stopPropagation(); openProjectManager(); }
        });
        setTimeout(() => { inp.focus(); inp.select(); }, 20);
        return h('div', { class: 'proj' + (isCur ? ' cur' : '') },
          h('div', { class: 'proj-edit' }, inp,
            h('button', { class: 'sm primary', onclick: save }, '保存'),
            h('button', { class: 'sm', onclick: () => openProjectManager() }, '取消')));
      }
      return h('div', { class: 'proj' + (isCur ? ' cur' : '') },
        h('div', { class: 'nm' },
          h('div', { class: 'title' }, p.name),
          h('small', {}, `${info.count} 帧 · ${fmtBytes(info.bytes)} · ${new Date(p.createdAt).toLocaleString()}`)),
        isCur
          ? h('button', { class: 'sm', disabled: true }, '当前')
          : h('button', { class: 'sm primary', onclick: async () => { await loadProject(p.id); openProjectManager(); } }, '切换'),
        h('button', { class: 'sm', title: '重命名', onclick: () => openProjectManager(p.id) }, icon('edit', 13)),
        info.count > 0
          ? h('button', {
              class: 'sm',
              title: '清空该项目所有截图',
              onclick: () => confirmAction(`清空「${p.name}」的 ${info.count} 张截图？`, '项目本身会保留，所有截图将从 IndexedDB 永久删除。', async () => {
                await db.clearProjectShots(p.id);
                if (p.id === state.projectId) await loadProject(p.id);
                toast('已清空项目截图');
                openProjectManager();
              }),
            }, '清空')
          : null,
        h('button', {
          class: 'sm danger',
          title: '删除项目',
          onclick: () => confirmAction(`删除项目「${p.name}」？`, `连同其下的 ${info.count} 张截图（${fmtBytes(info.bytes)}）将从 IndexedDB 永久删除，不可恢复。`, async () => {
            await db.deleteProject(p.id);
            state.projects = state.projects.filter((x) => x.id !== p.id);
            if (p.id === state.projectId) {
              await loadProject(state.projects.length ? state.projects[state.projects.length - 1].id : null);
            } else {
              renderProjects();
            }
            toast(`已删除项目「${p.name}」`);
            openProjectManager();
          }),
        }, icon('trash', 13)));
    });

    const banner = h('div', { class: 'stat-banner' },
      h('span', {}, 'IndexedDB 已存 ', h('strong', {}, `${st.totalShots} 帧`), ' · ', h('strong', {}, fmtBytes(st.totalBytes))),
      st.orphanIds.length
        ? h('button', {
            class: 'sm danger',
            onclick: async () => {
              await db.deleteShots(st.orphanIds);
              toast(`已清理 ${st.orphanIds.length} 条孤儿缓存（${fmtBytes(st.orphanBytes)}）`);
              openProjectManager();
            },
          }, `清理 ${st.orphanIds.length} 条孤儿数据`)
        : h('span', { style: { color: 'var(--ok)' } }, '无残留垃圾'));

    showModal([
      h('div', { class: 'dlg-hd' }, h('h3', {}, '项目管理与存储'), h('button', { class: 'icon', onclick: closeModal }, icon('close', 16))),
      banner,
      h('div', { class: 'proj-list' }, ...(rows.length ? rows : [h('div', { class: 'hint' }, '还没有项目，点击下方新建，或直接截图自动创建。')])),
      h('div', { class: 'actions' },
        h('button', { onclick: () => openNewProjectModal(true) }, icon('plus', 14), '新建项目'),
        h('button', { class: 'primary', onclick: closeModal }, '完成')),
    ]);
  }

  /* ---------- 设置弹窗 ---------- */
  function openSettings(draft = { ...settings }) {
    const inputs = {};
    const text = (key) => (inputs[key] = h('input', { type: 'text', value: draft[key], spellcheck: false, placeholder: 'CSS 选择器，可点右侧“点选”' }));
    const num = (key, min = 0, max = 60000) => (inputs[key] = h('input', { type: 'number', value: draft[key], min, max }));
    const chkHideWatermark = h('input', { type: 'checkbox', checked: !!draft.hideWatermark });
    const read = () => {
      const d = { nextSelector: inputs.nextSelector.value.trim(), hideWatermark: chkHideWatermark.checked };
      for (const k of ['captureDelay', 'frameDelay', 'lastFrameDelay', 'scale']) {
        d[k] = Math.max(0, Number(inputs[k].value) || 0);
      }
      d.scale = clamp(d.scale, 10, 100);
      return d;
    };
    showModal([
      h('div', { class: 'dlg-hd' }, h('h3', {}, `参数设置 · v${VERSION}`), h('button', { class: 'icon', onclick: closeModal }, icon('close', 16))),
      h('div', { class: 'row' },
        h('label', {}, '“下一根”按钮'),
        text('nextSelector'),
        h('button', { class: 'sm', onclick: () => startPick(read(), false) }, icon('target', 13), '点选'),
        h('button', { class: 'sm', onclick: () => testSelector(inputs.nextSelector.value.trim()) }, '测试')),
      h('div', { class: 'hint' }, '点选时向上滚动滚轮可选中父级元素；建议选到按钮本体，避免点在内部 SVG 图标上导致漏触发。'),
      h('div', { class: 'row' }, h('label', {}, '截图延迟'), num('captureDelay'), h('span', { class: 'unit' }, 'ms（点下一根后等待渲染）')),
      h('div', { class: 'row' }, h('label', {}, '默认每帧时长'), num('frameDelay', 20), h('span', { class: 'unit' }, 'ms')),
      h('div', { class: 'row' }, h('label', {}, '默认末帧停留'), num('lastFrameDelay', 20), h('span', { class: 'unit' }, 'ms')),
      h('div', { class: 'row' }, h('label', {}, '默认导出缩放'), num('scale', 10, 100), h('span', { class: 'unit' }, '%（10–100）')),
      h('div', { class: 'row' }, h('label', {}, '隐藏回放水印'), chkHideWatermark, h('span', { class: 'unit' }, '隐藏页面上的“回放 / 历史模式”水印')),
      h('div', { class: 'actions' },
        h('button', { onclick: closeModal }, '取消'),
        h('button', {
          class: 'primary',
          onclick: () => {
            saveSettings(read());
            applyHideWatermark();
            closeModal();
            renderStatus();
            renderRegion();
            updateFooterInfo();
            toast('设置已保存');
          },
        }, '保存设置')),
    ]);
  }

  function testSelector(sel) {
    if (!sel) return toast('选择器为空', 'error');
    let els;
    try { els = [...document.querySelectorAll(sel)]; } catch { return toast('选择器语法有误', 'error'); }
    if (!els.length) return toast('当前页面未匹配到任何元素', 'error');
    const r = els[0].getBoundingClientRect();
    Object.assign(hl.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    hl.hidden = false;
    setTimeout(() => { hl.hidden = true; }, 1600);
    toast(`匹配到 ${els.length} 个元素${els.length > 1 ? '（将监听首个）' : ''}`);
  }

  /* ---------- 截图区域：页面常驻框 ---------- */
  let editing = false;
  const regionPx = (g = settings.region) => g && {
    x: g.x * innerWidth,
    y: g.y * innerHeight,
    w: g.w * innerWidth,
    h: g.h * innerHeight,
  };

  function renderRegion() {
    const r = regionPx();
    const visible = state.drawerOpen || recording;
    rframe.hidden = !r || !visible;
    rchip.hidden = !visible || !r;
    rframe.classList.toggle('rec', recording);
    rchip.classList.toggle('rec', recording);
    rchip.classList.toggle('warn', !r);

    if (r && visible) {
      Object.assign(rframe.style, { left: r.x - 3 + 'px', top: r.y - 3 + 'px', width: r.w + 6 + 'px', height: r.h + 6 + 'px' });
      rchip.replaceChildren(
        h('i', { class: 'rdot' }),
        h('span', {}, `${recording ? '录制中 · ' : '选区 '}${Math.round(r.w)}×${Math.round(r.h)}`),
        h('button', { onclick: () => startEdit() }, '调整'),
        h('button', { onclick: clearRegion }, '清除')
      );
      const cw = rchip.offsetWidth, ch = rchip.offsetHeight;
      let nb = null;
      try { nb = settings.nextSelector && document.querySelector(settings.nextSelector)?.getBoundingClientRect(); } catch { /* ignore */ }
      const cands = [
        [r.x, r.y - ch - 10],
        [r.x, r.y + r.h + 10],
        [r.x + r.w - cw, r.y - ch - 10],
        [r.x + r.w - cw, r.y + r.h + 10],
        [r.x + 8, r.y + 8],
      ];
      const dr = state.drawerOpen ? drawer.getBoundingClientRect() : null;
      const fits = ([x, y]) => x >= 4 && y >= 4 && x + cw <= innerWidth - 4 && y + ch <= innerHeight - 4
        && !(nb && x < nb.right + 6 && x + cw > nb.left - 6 && y < nb.bottom + 6 && y + ch > nb.top - 6)
        && !(dr && x < dr.right + 4 && x + cw > dr.left - 4 && y < dr.bottom + 4 && y + ch > dr.top - 4);
      const [x, y] = cands.find(fits) || cands[4];
      Object.assign(rchip.style, { left: x + 'px', top: y + 'px', bottom: 'auto' });
    }
    renderStatus();
  }

  function clearRegion() {
    saveSettings({ region: null });
    renderRegion();
    toast('已清除截图区域');
  }

  function startEdit() {
    if (editing) return;
    editing = true;
    closeModal();
    app.classList.add('picking');
    const W = innerWidth, H = innerHeight, MIN = 20;
    let r = regionPx();
    const boxDim = h('div', { class: 'rbox-dim' });
    const box = h('div', { class: 'rbox' }, boxDim, ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((d) => h('i', { class: 'rh ' + d, 'data-d': d })));
    const label = h('span', { class: 'dim' });
    const ov = h('div', { class: 'rgn' }, box);

    const paint = () => {
      box.hidden = !r;
      if (r) {
        Object.assign(box.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
        const dimTxt = `${Math.round(r.w)} × ${Math.round(r.h)}`;
        boxDim.textContent = dimTxt;
        boxDim.style.top = r.y < 30 ? '6px' : '-26px';
        label.textContent = dimTxt;
      } else {
        label.textContent = '未选区';
      }
    };

    const finish = () => {
      window.removeEventListener('keydown', onKey, true);
      ov.remove();
      bar.remove();
      app.classList.remove('picking');
      editing = false;
      renderRegion();
    };

    const commit = () => {
      if (!r || r.w < MIN || r.h < MIN) return toast('请拖出一个区域（至少 20×20）', 'error');
      const x = clamp(r.x, 0, W - MIN), y = clamp(r.y, 0, H - MIN);
      saveSettings({ region: { x: x / W, y: y / H, w: Math.min(r.w, W - x) / W, h: Math.min(r.h, H - y) / H } });
      finish();
      toast('截图区域已保存');
    };

    const bar = h('div', { class: 'rbar' },
      '拖拽框选截图区域（Enter 确认 · Esc 取消）',
      label,
      h('button', { class: 'ok', onclick: commit }, '确定'),
      h('button', { onclick: finish }, '取消'),
      h('button', { onclick: () => { saveSettings({ region: null }); finish(); toast('已清除截图区域'); } }, '清除'));

    let drag = null;
    ov.addEventListener('pointerdown', (e) => {
      ov.setPointerCapture(e.pointerId);
      const d = e.target.dataset?.d;
      drag = { px: clamp(e.clientX, 0, W), py: clamp(e.clientY, 0, H), o: r && { ...r }, d, mode: d ? 'resize' : e.target === box ? 'move' : 'draw' };
    });
    ov.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const cx = clamp(e.clientX, 0, W), cy = clamp(e.clientY, 0, H);
      const dx = cx - drag.px, dy = cy - drag.py, o = drag.o, d = drag.d;
      if (drag.mode === 'draw') {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        r = { x: Math.min(drag.px, cx), y: Math.min(drag.py, cy), w: Math.abs(dx), h: Math.abs(dy) };
      } else if (drag.mode === 'move') {
        r = { ...o, x: clamp(o.x + dx, 0, W - o.w), y: clamp(o.y + dy, 0, H - o.h) };
      } else {
        let x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
        if (d.includes('e')) x2 = clamp(x2 + dx, 0, W);
        if (d.includes('s')) y2 = clamp(y2 + dy, 0, H);
        if (d.includes('w')) x1 = clamp(x1 + dx, 0, W);
        if (d.includes('n')) y1 = clamp(y1 + dy, 0, H);
        r = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
      }
      paint();
    });
    ov.addEventListener('pointerup', () => { drag = null; });
    box.addEventListener('dblclick', commit);

    const onKey = (e) => {
      if (e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Enter') commit();
      else finish();
    };
    window.addEventListener('keydown', onKey, true);
    app.append(ov, bar);
    paint();
  }

  /* ---------- 元素拾取 ---------- */
  function cssPath(el) {
    const q = (s) => { try { return document.querySelectorAll(s); } catch { return []; } };
    const seg = (n) => {
      if (n.id && !/\d{4,}/.test(n.id) && q('#' + CSS.escape(n.id)).length === 1) return { s: '#' + CSS.escape(n.id), abs: true };
      let s = n.tagName.toLowerCase();
      for (const a of ['data-testid', 'data-test', 'data-qa', 'data-name', 'aria-label', 'title', 'name']) {
        const v = n.getAttribute(a);
        if (v && v.length < 40) { s += `[${a}="${v.replace(/["\\]/g, '\\$&')}"]`; break; }
      }
      s += [...n.classList].filter((c) => !/\d/.test(c) && c.length < 30).slice(0, 2).map((c) => '.' + CSS.escape(c)).join('');
      const p = n.parentElement;
      if (p && p.querySelectorAll(':scope > ' + s).length > 1) {
        s += `:nth-of-type(${[...p.children].filter((x) => x.tagName === n.tagName).indexOf(n) + 1})`;
      }
      return { s, abs: false };
    };
    const parts = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const { s, abs } = seg(n);
      parts.unshift(s);
      const sel = parts.join(' ');
      const m = q(sel);
      if (m.length === 1 && m[0] === el) return sel;
      if (abs) break;
    }
    return parts.join(' ');
  }

  function startPick(draft, directSave = false) {
    closeModal();
    app.classList.add('picking');
    let cur = null, stack = [];
    const mark = () => {
      const r = cur.getBoundingClientRect();
      Object.assign(hl.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      hl.hidden = false;
      pickbar.textContent = `点选“下一根”按钮（滚轮上滚=父元素 · 点击确认 · Esc 取消）  ${cssPath(cur)}`;
    };
    pickbar.textContent = '点选“下一根”按钮：移动鼠标到目标按钮上，滚轮上滚选父元素，点击确认，Esc 取消';
    pickbar.hidden = false;
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
    const onMove = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || el === host || el === cur) return;
      if (stack.length && cur.contains(el)) return;
      cur = el;
      stack = [];
      mark();
    };
    const onWheel = (e) => {
      if (!cur) return;
      stop(e);
      if (e.deltaY < 0 && cur.parentElement && cur.parentElement !== document.documentElement) { stack.push(cur); cur = cur.parentElement; }
      else if (e.deltaY > 0 && stack.length) cur = stack.pop();
      mark();
    };
    const end = (sel) => {
      for (const t of ['mousemove', 'click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu']) {
        window.removeEventListener(t, t === 'mousemove' ? onMove : onBlock, true);
      }
      window.removeEventListener('wheel', onWheel, true);
      window.removeEventListener('keydown', onKey, true);
      app.classList.remove('picking');
      pickbar.hidden = true;
      hl.hidden = true;
      if (directSave) {
        if (sel) {
          saveSettings({ nextSelector: sel });
          renderStatus();
          renderRegion();
          toast('已绑定“下一根”按钮');
        }
      } else {
        if (sel) draft.nextSelector = sel;
        openSettings(draft);
      }
    };
    const onBlock = (e) => {
      stop(e);
      if (e.type === 'click' && cur) end(cssPath(cur));
    };
    const onKey = (e) => { if (e.key === 'Escape') { stop(e); end(null); } };
    window.addEventListener('mousemove', onMove, true);
    for (const t of ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu']) window.addEventListener(t, onBlock, true);
    window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    window.addEventListener('keydown', onKey, true);
  }

  /* ---------- 导出 GIF（参数微调 + 进度条 + 取消 + 预览后下载） ---------- */
  let exporting = false;
  function openExportModal() {
    if (!state.shots.length) return toast('没有截图可导出', 'error');
    const first = state.shots[0];
    let previewUrl = null;
    let previewBlob = null;
    let cancelled = false;

    const inFrame = h('input', { type: 'number', value: settings.frameDelay, min: 20, max: 10000 });
    const inLast = h('input', { type: 'number', value: settings.lastFrameDelay, min: 20, max: 30000 });
    const inScale = h('input', { type: 'number', value: settings.scale, min: 10, max: 100 });
    const estEl = h('span', { class: 'unit' });
    const updateEst = () => {
      const sc = clamp(Number(inScale.value) || 100, 10, 100) / 100;
      const w = Math.max(1, Math.round(first.w * sc));
      const hgt = Math.max(1, Math.round(first.h * sc));
      estEl.textContent = `%（约 ${w}×${hgt} px，共 ${state.shots.length} 帧）`;
    };
    inScale.addEventListener('input', updateEst);
    updateEst();

    const progFill = h('div', { class: 'prog-fill' });
    const progLeft = h('span');
    const progRight = h('span');
    const progWrap = h('div', { class: 'prog-wrap', hidden: true },
      h('div', { class: 'prog-track' }, progFill),
      h('div', { class: 'prog-txt' }, progLeft, progRight));
    const prevImg = h('img');
    const prevBox = h('div', { class: 'prev-box', hidden: true }, prevImg);

    const btnGen = h('button', { class: 'primary' }, icon('film', 15), '生成 GIF');
    const btnDl = h('button', { class: 'primary', hidden: true }, icon('download', 15), '下载 GIF');
    const btnCancel = h('button', {
      onclick: () => {
        if (exporting) cancelled = true;
        else closeModal();
      },
    }, '关闭');

    btnDl.addEventListener('click', () => {
      if (!previewBlob || !previewUrl) return;
      const name = (state.projects.find((p) => p.id === state.projectId)?.name || 'kgif').replace(/[\\/:*?"<>|]/g, '_');
      const a = h('a', { href: previewUrl, download: `${name}-${stamp()}.gif` });
      document.body.append(a);
      a.click();
      setTimeout(() => a.remove(), 200);
      toast(`已开始下载（${fmtBytes(previewBlob.size)}）`);
    });

    btnGen.addEventListener('click', async () => {
      if (exporting) return;
      const frameDelay = Math.max(20, Number(inFrame.value) || 500);
      const lastFrameDelay = Math.max(20, Number(inLast.value) || 1500);
      const scalePct = clamp(Number(inScale.value) || 100, 10, 100);
      saveSettings({ frameDelay, lastFrameDelay, scale: scalePct });
      updateFooterInfo();

      exporting = true;
      cancelled = false;
      btnGen.disabled = true;
      btnDl.hidden = true;
      prevBox.hidden = true;
      progWrap.hidden = false;
      btnCancel.textContent = '取消生成';
      updateFooterInfo();

      try {
        const { GIFEncoder, quantize, applyPalette } = gifenc;
        const n = state.shots.length;
        const scale = scalePct / 100;
        const gif = GIFEncoder();
        let cv, ctx, W, H;

        for (let i = 0; i < n; i++) {
          if (cancelled) throw new Error('__CANCELLED__');
          progFill.style.width = `${Math.round(((i + 1) / n) * 100)}%`;
          progLeft.textContent = `正在编码第 ${i + 1} / ${n} 帧...`;
          progRight.textContent = `${Math.round(((i + 1) / n) * 100)}%`;

          const rec = await db.getShot(state.shots[i].id);
          if (!rec?.blob) continue;
          const bmp = await createImageBitmap(rec.blob);
          if (!cv) {
            W = Math.max(1, Math.round(bmp.width * scale));
            H = Math.max(1, Math.round(bmp.height * scale));
            cv = document.createElement('canvas');
            cv.width = W;
            cv.height = H;
            ctx = cv.getContext('2d', { willReadFrequently: true });
          }
          ctx.clearRect(0, 0, W, H);
          ctx.drawImage(bmp, 0, 0, W, H);
          bmp.close();

          const { data } = ctx.getImageData(0, 0, W, H);
          const palette = quantize(data, 256);
          gif.writeFrame(applyPalette(data, palette), W, H, {
            palette,
            delay: i === n - 1 ? lastFrameDelay : frameDelay,
          });
          await wait(0);
        }

        gif.finish();
        const blob = new Blob([gif.bytes()], { type: 'image/gif' });
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewBlob = blob;
        previewUrl = URL.createObjectURL(blob);
        prevImg.src = previewUrl;
        prevBox.hidden = false;
        btnDl.hidden = false;
        btnGen.className = '';
        btnGen.textContent = '重新生成';
        progLeft.textContent = `生成完成：${n} 帧 · ${W}×${H} px`;
        progRight.textContent = fmtBytes(blob.size);
      } catch (e) {
        if (e.message === '__CANCELLED__') {
          progLeft.textContent = '已取消生成';
          progRight.textContent = '';
          toast('已取消导出');
        } else {
          progLeft.textContent = '导出失败：' + e.message;
          toast('导出失败：' + e.message, 'error');
        }
      } finally {
        exporting = false;
        btnGen.disabled = false;
        btnCancel.textContent = '关闭';
        updateFooterInfo();
      }
    });

    showModal([
      h('div', { class: 'dlg-hd' }, h('h3', {}, '导出 GIF 动画'), h('button', { class: 'icon', onclick: () => { if (!exporting) closeModal(); else cancelled = true; } }, icon('close', 16))),
      h('div', { class: 'row' }, h('label', {}, '每帧时长'), inFrame, h('span', { class: 'unit' }, 'ms')),
      h('div', { class: 'row' }, h('label', {}, '末帧停留'), inLast, h('span', { class: 'unit' }, 'ms')),
      h('div', { class: 'row' }, h('label', {}, '输出缩放'), inScale, estEl),
      progWrap,
      prevBox,
      h('div', { class: 'actions' }, btnCancel, btnGen, btnDl),
    ], () => {
      if (exporting) cancelled = true;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    });
  }

  /* ---------- 触发：点“下一根” / 快捷键 ---------- */
  document.addEventListener('click', (e) => {
    if (!recording || !settings.nextSelector || e.target === host || !(e.target instanceof Element)) return;
    let hit = false;
    try { hit = !!e.target.closest(settings.nextSelector); } catch { /* ignore */ }
    if (hit) setTimeout(shoot, settings.captureDelay);
  }, true);

  window.addEventListener('keydown', (e) => {
    if (lb || editing) return;
    if (e.altKey && e.code === 'KeyS' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      shoot();
    }
  }, true);

  /* ---------- 启动 ---------- */
  const start = async () => {
    document.documentElement.append(host);
    state.projects = await db.projects();
    const saved = kv.get('activeProjectId', null);
    const initial = state.projects.find((p) => p.id === saved) || state.projects[state.projects.length - 1];
    await loadProject(initial ? initial.id : null);
    syncRecordUi();
    setOpen(kv.get('drawerOpen', true));
    window.addEventListener('resize', () => {
      if (!editing) renderRegion();
      fabWrap.style.bottom = clamp(parseFloat(fabWrap.style.bottom) || 88, 16, innerHeight - 60) + 'px';
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
