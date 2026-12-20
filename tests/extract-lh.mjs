// extract-lh.mjs v2 — with detail mode
// Usage:
//   node extract-lh.mjs ./lighthouse-reports            ← summary (همه صفحات)
//   node extract-lh.mjs ./lighthouse-reports/shop.json  ← detail (یک صفحه)

import fs from 'fs';
import path from 'path';

const input = process.argv[2];
if (!input) {
  console.log('Usage: node extract-lh.mjs <folder | file.json>');
  process.exit(1);
}

const shortDesc = (t, max = 280) => {
  if (!t) return '';
  t = t.replace(/\[Learn more[^\]]*\]\([^)]+\)/g, '').trim().replace(/\s+/g, ' ');
  return t.length > max ? t.slice(0, max) + '...' : t;
};

const shortUrl = (u, max = 70) => (u || '').replace(/^https?:\/\/[^/]+/, '').slice(0, max);
const kb = (b) => Math.round((b || 0) / 1024);
const ms = (m) => Math.round(m || 0);

function extractSummary(filePath) {
  const d = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const url = d.finalUrl || d.requestedUrl || '?';
  const cats = d.categories || {};
  const a = d.audits || {};
  let out = `\n==================== ${url} ====================\n`;

  out += `\n## SCORES\n`;
  for (const c of Object.values(cats)) {
    out += `- ${c.title}: ${c.score != null ? Math.round(c.score * 100) : 'N/A'}\n`;
  }

  out += `\n## METRICS\n`;
  for (const [L, id] of Object.entries({
    FCP: 'first-contentful-paint', LCP: 'largest-contentful-paint',
    TBT: 'total-blocking-time', CLS: 'cumulative-layout-shift',
    SI: 'speed-index', TTFB: 'server-response-time',
  })) {
    const x = a[id];
    if (x) out += `- ${L}: ${x.displayValue || x.numericValue || 'N/A'}\n`;
  }

  // LCP element + phases
  const lcpEl = a['largest-contentful-paint-element'];
  if (lcpEl?.details?.items?.[0]?.node) {
    const n = lcpEl.details.items[0].node;
    out += `\n## LCP ELEMENT\n- selector: ${n.selector}\n- snippet: ${(n.snippet || '').slice(0, 150)}\n`;
  }
  if (lcpEl?.details?.items?.[0]?.items) {
    out += `\n## LCP PHASES\n`;
    for (const p of lcpEl.details.items[0].items) {
      out += `- ${p.phase || p.label}: ${ms(p.timing || p.value)}ms\n`;
    }
  }

  // Opportunities (title only)
  out += `\n## OPPORTUNITIES (>50ms)\n`;
  const opps = Object.values(a)
    .filter((x) => x.details?.type === 'opportunity' && (x.details.overallSavingsMs || 0) > 50)
    .sort((x, y) => (y.details.overallSavingsMs || 0) - (x.details.overallSavingsMs || 0));
  if (!opps.length) out += `_none_\n`;
  else for (const o of opps.slice(0, 10)) {
    out += `- ${o.title} — ${ms(o.details.overallSavingsMs)}ms / ${kb(o.details.overallSavingsBytes)}KB\n`;
  }

  // Failed diagnostics (title only)
  out += `\n## FAILED AUDITS (<0.9)\n`;
  const fails = Object.values(a)
    .filter((x) => x.score != null && x.score < 0.9 &&
      !['informative', 'manual', 'notApplicable'].includes(x.scoreDisplayMode))
    .sort((x, y) => (x.score ?? 1) - (y.score ?? 1));
  if (!fails.length) out += `_none_\n`;
  else for (const x of fails.slice(0, 15)) {
    out += `- [${Math.round((x.score || 0) * 100)}] ${x.title}${x.displayValue ? ' — ' + x.displayValue : ''}\n`;
  }

  // Errors count
  const errs = a['errors-in-console']?.details?.items?.length || 0;
  const net = a['network-requests']?.details?.items || [];
  const failedReqs = net.filter((r) => r.statusCode >= 400 || r.statusCode === 0).length;
  out += `\n## COUNTERS\n- console errors: ${errs}\n- failed requests: ${failedReqs}\n`;

  // Weight
  const w = a['total-byte-weight'];
  if (w) out += `\n## WEIGHT\n- total: ${w.displayValue}\n`;

  return out;
}

function extractDetail(filePath) {
  const d = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const url = d.finalUrl || d.requestedUrl || '?';
  const cats = d.categories || {};
  const a = d.audits || {};
  let out = `\n==================== ${url} (DETAIL) ====================\n`;

  out += `\n## SCORES\n`;
  for (const c of Object.values(cats)) {
    out += `- ${c.title}: ${c.score != null ? Math.round(c.score * 100) : 'N/A'}\n`;
  }

  out += `\n## METRICS\n`;
  for (const [L, id] of Object.entries({
    FCP: 'first-contentful-paint', LCP: 'largest-contentful-paint',
    TBT: 'total-blocking-time', CLS: 'cumulative-layout-shift',
    SI: 'speed-index', TTI: 'interactive', TTFB: 'server-response-time',
  })) {
    const x = a[id];
    if (x) out += `- ${L}: ${x.displayValue || x.numericValue || 'N/A'}\n`;
  }

  // LCP element + phases
  const lcpEl = a['largest-contentful-paint-element'];
  if (lcpEl?.details?.items?.[0]?.node) {
    const n = lcpEl.details.items[0].node;
    out += `\n## LCP ELEMENT\n- selector: ${n.selector}\n- tag: ${(n.nodeLabel || '').slice(0, 120)}\n- snippet: ${(n.snippet || '').slice(0, 250)}\n`;
  }
  if (lcpEl?.details?.items?.[0]?.items) {
    out += `\n## LCP PHASES\n`;
    for (const p of lcpEl.details.items[0].items) {
      out += `- ${p.phase || p.label}: ${ms(p.timing || p.value)}ms\n`;
    }
  }

  // ---- FAILED AUDITS with DETAILS ----
  out += `\n## FAILED AUDITS (with details)\n`;
  const fails = Object.values(a)
    .filter((x) => x.score != null && x.score < 0.9 &&
      !['informative', 'manual', 'notApplicable'].includes(x.scoreDisplayMode))
    .sort((x, y) => (x.score ?? 1) - (y.score ?? 1));

  for (const x of fails.slice(0, 30)) {
    out += `\n### [${Math.round((x.score || 0) * 100)}] ${x.title}\n`;
    if (x.displayValue) out += `- value: ${x.displayValue}\n`;
    out += `- what: ${shortDesc(x.description, 250)}\n`;

    // details.items — max 6 items per audit
    const items = x.details?.items;
    if (Array.isArray(items) && items.length) {
      for (const it of items.slice(0, 6)) {
        const parts = [];
        if (it.url) parts.push(shortUrl(it.url));
        if (it.wastedBytes) parts.push(`${kb(it.wastedBytes)}KB`);
        if (it.totalBytes) parts.push(`total ${kb(it.totalBytes)}KB`);
        if (it.wastedMs) parts.push(`${ms(it.wastedMs)}ms`);
        if (it.node?.selector) parts.push(`sel: ${it.node.selector.slice(0, 50)}`);
        if (it.description) parts.push(shortDesc(it.description, 100));
        if (it.source) parts.push(`src: ${it.source}`);
        if (it.statusCode) parts.push(`status ${it.statusCode}`);
        if (it.transferSize) parts.push(`${kb(it.transferSize)}KB`);
        if (parts.length) out += `  - ${parts.join(' | ')}\n`;
      }
      if (items.length > 6) out += `  - ... +${items.length - 6} more\n`;
    }
  }

  // ---- CONSOLE ERRORS ----
  const errs = a['errors-in-console']?.details?.items || [];
  if (errs.length) {
    out += `\n## CONSOLE ERRORS (${errs.length})\n`;
    for (const e of errs.slice(0, 20)) {
      out += `- [${e.source || '?'}] ${shortDesc(e.description || '', 150)}\n`;
      if (e.url) out += `  url: ${shortUrl(e.url, 80)}\n`;
    }
  }

  // ---- FAILED REQUESTS ----
  const net = a['network-requests']?.details?.items || [];
  const failedReqs = net.filter((r) => r.statusCode >= 400 || r.statusCode === 0);
  if (failedReqs.length) {
    out += `\n## FAILED REQUESTS (${failedReqs.length})\n`;
    for (const r of failedReqs.slice(0, 20)) {
      out += `- [${r.statusCode || 'ERR'}] ${shortUrl(r.url, 85)} (${kb(r.transferSize)}KB)\n`;
    }
  }

  // ---- THIRD PARTY ----
  const tp = a['third-party-summary']?.details?.items || [];
  if (tp.length) {
    out += `\n## THIRD PARTY\n`;
    for (const it of tp.slice(0, 10)) {
      out += `- ${it.entity?.text || it.entity}: blocking ${ms(it.blockingTime)}ms, ${kb(it.transferSize)}KB\n`;
    }
  }

  // ---- MAIN THREAD BREAKDOWN ----
  const mt = a['mainthread-work-breakdown']?.details?.items || [];
  if (mt.length) {
    out += `\n## MAIN THREAD BREAKDOWN\n`;
    for (const it of mt.slice(0, 10)) {
      out += `- ${it.groupLabel || it.group}: ${ms(it.duration)}ms\n`;
    }
  }

  // ---- JS BOOTUP TIME ----
  const bu = a['bootup-time']?.details?.items || [];
  if (bu.length) {
    out += `\n## JS BOOTUP TIME (top 8)\n`;
    const items = bu
      .filter((i) => (i.total || 0) > 0)
      .sort((x, y) => (y.total || 0) - (x.total || 0))
      .slice(0, 8);
    for (const it of items) {
      out += `- ${shortUrl(it.url)}: total ${ms(it.total)}ms (script ${ms(it.scripting)}ms, parse+compile ${ms(it.scriptParseCompile)}ms)\n`;
    }
  }

  // ---- LONG TASKS ----
  const lt = a['long-tasks']?.details?.items || [];
  if (lt.length) {
    out += `\n## LONG TASKS (${lt.length})\n`;
    for (const it of lt.slice(0, 10)) {
      out += `- ${shortUrl(it.url || '(inline)')}: ${ms(it.duration)}ms at t=${ms(it.startTime)}ms\n`;
    }
  }

  // ---- CRITICAL REQUEST CHAIN ----
  const crc = a['critical-request-chains']?.details?.chains;
  if (crc && Object.keys(crc).length) {
    out += `\n## CRITICAL REQUEST CHAIN\n`;
    for (const v of Object.values(crc).slice(0, 3)) {
      const r = v.request || {};
      out += `- root: ${shortUrl(r.url)} (${kb(r.transferSize)}KB)\n`;
      if (r.children) {
        const kids = Object.values(r.children || {}).slice(0, 4);
        for (const k of kids) {
          const kr = k.request || {};
          out += `  → ${shortUrl(kr.url)} (${kb(kr.transferSize)}KB, +${ms(kr.timing?.receiveHeadersEnd - (r.timing?.receiveHeadersEnd || 0))}ms)\n`;
        }
      }
    }
  }

  // ---- PAGE WEIGHT ----
  const w = a['total-byte-weight'];
  if (w) {
    out += `\n## PAGE WEIGHT\n- Total: ${w.displayValue}\n`;
    const items = w.details?.items || [];
    const byType = {};
    for (const it of items) {
      const t = it.resourceType || 'other';
      byType[t] = (byType[t] || 0) + (it.totalBytes || 0);
    }
    for (const [t, b] of Object.entries(byType).sort((x, y) => y[1] - x[1]).slice(0, 8)) {
      out += `- ${t}: ${kb(b)}KB\n`;
    }
  }

  // ---- TOP 15 REQUESTS ----
  const top = net
    .filter((i) => (i.transferSize || 0) > 0)
    .sort((x, y) => (y.transferSize || 0) - (x.transferSize || 0))
    .slice(0, 15);
  if (top.length) {
    out += `\n## TOP 15 LARGEST REQUESTS\n`;
    for (const it of top) {
      out += `- ${shortUrl(it.url, 75)} — ${kb(it.transferSize)}KB (${it.resourceType || '?'})\n`;
    }
  }

  return out;
}


const stat = fs.statSync(input);

if (stat.isDirectory()) {
  const files = fs.readdirSync(input)
    .filter((f) => f.endsWith('.json'))
    .sort();

  console.log(`Found ${files.length} JSON files`);

  const sumDir = path.join(input, '_summary');
  const detDir = path.join(input, '_detail');

  fs.mkdirSync(sumDir, { recursive: true });
  fs.mkdirSync(detDir, { recursive: true });

  let sumAll = '';

  for (const f of files) {
    const fp = path.join(input, f);
    const sum = extractSummary(fp);
    const det = extractDetail(fp);

    sumAll += sum;

    const outputName = f.replace(/\.json$/, '.txt');

    fs.writeFileSync(path.join(sumDir, outputName), sum);
    fs.writeFileSync(path.join(detDir, outputName), det);
  }

  fs.writeFileSync(
    path.join(input, '_SUMMARY-ALL.txt'),
    sumAll
  );

  console.log('\nSummary and Detail files updated successfully.');
  console.log(`Summary folder: ${sumDir}`);
  console.log(`Detail folder: ${detDir}`);

} else {
  const folder = path.dirname(input);
  const fileName = path.basename(input).replace(/\.json$/i, '.txt');

  const sumDir = path.join(folder, '_summary');
  const detDir = path.join(folder, '_detail');

  fs.mkdirSync(sumDir, { recursive: true });
  fs.mkdirSync(detDir, { recursive: true });

  const summary = extractSummary(input);
  const detail = extractDetail(input);

  const summaryPath = path.join(sumDir, fileName);
  const detailPath = path.join(detDir, fileName);

  fs.writeFileSync(summaryPath, summary);
  fs.writeFileSync(detailPath, detail);

  console.log('\n========== SUMMARY ==========');
  console.log(summary);

  console.log('\n========== DETAIL ==========');
  console.log(detail);

  console.log('\n========== FILES UPDATED ==========');
  console.log(`Summary: ${summaryPath}`);
  console.log(`Detail:  ${detailPath}`);
}
