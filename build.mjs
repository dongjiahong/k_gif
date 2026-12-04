// 把 vendor/gifenc.js（esbuild 打包的未压缩版）内联进 src/main.js，生成单文件油猴脚本 kgif.user.js
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// 每次构建自动把 version.txt 的补丁号 +1（--keep 只重建不升版本）
const prev = existsSync('version.txt') ? readFileSync('version.txt', 'utf8').trim() : '0.1.0';
const [maj, min, pat] = prev.split('.').map(Number);
const version = process.argv.includes('--keep') ? prev : `${maj}.${min}.${pat + 1}`;
writeFileSync('version.txt', version + '\n');

const header = `// ==UserScript==
// @name         K-GIF 回放截图
// @namespace    k_gif
// @version      ${version}
// @description  回放时点“下一根”自动截 K 线面板，截图抽屉预览/删除，按项目导出 GIF
// @match        https://openmarket.xyz/chart/*
// @match        *://*.openmarket.*/*
// @noframe
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// ==/UserScript==
`;

const gifenc = `/* eslint-disable */\n${readFileSync('vendor/gifenc.js', 'utf8')}\n/* eslint-enable */\n`;

writeFileSync('kgif.user.js', header + '\n' + gifenc + '\n' + readFileSync('src/main.js', 'utf8').replace('__VERSION__', version));
console.log(`built kgif.user.js v${version}`);
