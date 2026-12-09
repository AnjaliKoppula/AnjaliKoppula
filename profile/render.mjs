// Renders the animated SVG cards for the GitHub profile README.
// Original code for Anjali's profile. No dependencies: run `node profile/render.mjs`.
// Content lives in profile/data.json; fonts and images are embedded so the cards
// render the same on github.com (images there can't load external files).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(DIR, 'cards')
const data = JSON.parse(fs.readFileSync(path.join(DIR, 'data.json'), 'utf8'))
fs.mkdirSync(OUT, { recursive: true })

/* ── palette (same as the portfolio) ── */
const C = { bg: '#FFF9F5', tint: '#FFEFE7', peach: '#FFE5D9', peach2: '#FFD3C2', coral: '#FF8066', coralD: '#F2664A', ink: '#30221F', muted: '#7A6A66', line: '#F1E2DA', white: '#FFFFFF', code: '#2A1E1B' }

/* ── helpers ── */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const b64 = (f) => fs.readFileSync(path.join(DIR, f)).toString('base64')
const FONTS = {
  display: `@font-face{font-family:'Bri';src:url(data:font/woff2;base64,${b64('fonts/bricolage.woff2')}) format('woff2');font-weight:200 800}`,
  body: `@font-face{font-family:'DM';src:url(data:font/woff2;base64,${b64('fonts/dmsans.woff2')}) format('woff2');font-weight:100 1000}`,
  hand: `@font-face{font-family:'Cav';src:url(data:font/woff2;base64,${b64('fonts/caveat.woff2')}) format('woff2');font-weight:700}`,
}
const img = (f) => `data:image/jpeg;base64,${b64('assets/' + f)}`
const BASE = `
  .d{font-family:'Bri',system-ui,sans-serif}.b{font-family:'DM',system-ui,sans-serif}.h{font-family:'Cav',cursive}
  .m{font-family:ui-monospace,SFMono-Regular,Consolas,'Liberation Mono',monospace}
  @media (prefers-reduced-motion: reduce){*{animation:none!important}}`

function svg(w, h, css, body, fonts = ['display', 'body']) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<style>${fonts.map((f) => FONTS[f]).join('')}${BASE}${css}</style>
${body}
</svg>`
}
const card = (w, h, fill = C.bg) => `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="22" fill="${fill}" stroke="${C.line}" stroke-width="2"/>`
const write = (name, s) => { fs.writeFileSync(path.join(OUT, name + '.svg'), s); console.log('  ✓', name, (s.length / 1024).toFixed(0) + ' KB') }
// rough text width for DM Sans
const tw = (s, size) => s.length * size * 0.55
function wrap(text, size, maxW) {
  const words = text.split(' '), lines = []; let cur = ''
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (tw(t, size) > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur)
  return lines
}
const chip = (x, y, label, { size = 13, fill = C.peach, color = C.ink, pad = 12, h = 28 } = {}) => {
  const w = Math.round(tw(label, size) + pad * 2)
  return { w, svg: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/><text x="${x + w / 2}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" class="b" font-size="${size}" font-weight="600" fill="${color}">${esc(label)}</text>` }
}

/* ── 1. header ── */
function header() {
  const W = 900, H = 330
  const cycle = 12, n = data.roles.length, slot = 100 / n
  const roleCss = data.roles.map((_, i) => {
    const a = (i * slot).toFixed(2), b = (i * slot + slot * 0.55).toFixed(2), c = ((i + 1) * slot - 2).toFixed(2), d = ((i + 1) * slot).toFixed(2)
    return `@keyframes r${i}{0%,${a}%{opacity:0}${(+a + 0.01).toFixed(2)}%{opacity:1}${c}%{opacity:1}${d}%,100%{opacity:0}}
      @keyframes t${i}{0%,${a}%{transform:translateX(0)}${b}%,100%{transform:translateX(560px)}}
      .role${i}{animation:r${i} ${cycle}s infinite}.cov${i}{animation:t${i} ${cycle}s steps(28,end) infinite}`
  }).join('')
  const css = `
    .spin{transform-box:fill-box;transform-origin:center;animation:spin 18s linear infinite}
    .spinr{transform-box:fill-box;transform-origin:center;animation:spin 26s linear infinite reverse}
    @keyframes spin{to{transform:rotate(360deg)}}
    .blob{transform-box:fill-box;transform-origin:center;animation:blob 9s ease-in-out infinite alternate}
    @keyframes blob{to{transform:scale(1.08) rotate(8deg)}}
    .sq{stroke-dasharray:520;stroke-dashoffset:520;animation:draw 1.6s .6s ease forwards}
    @keyframes draw{to{stroke-dashoffset:0}}
    .up{opacity:0;animation:up .8s ease forwards}@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    .caret{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
    .wave{transform-box:fill-box;transform-origin:70% 70%;animation:wave 2.4s ease-in-out infinite}
    @keyframes wave{0%,60%,100%{transform:rotate(0)}10%,30%{transform:rotate(16deg)}20%,40%{transform:rotate(-8deg)}}
    ${roleCss}`
  const facts = data.facts.map((f, i) => `<g class="up" style="animation-delay:${0.9 + i * 0.15}s"><circle cx="352" cy="${192 + i * 26}" r="4" fill="${C.coral}"/><text x="366" y="${197 + i * 26}" class="b" font-size="15" fill="${C.ink}">${esc(f)}</text></g>`).join('')
  let sx = 344
  const stats = data.stats.map((s, i) => {
    const w = Math.max(88, tw(s.label, 12) + 30)
    const g = `<g class="up" style="animation-delay:${1.4 + i * 0.12}s"><rect x="${sx}" y="268" width="${w}" height="44" rx="12" fill="${C.white}" stroke="${C.line}"/><text x="${sx + 14}" y="290" class="d" font-size="20" font-weight="800" fill="${C.coralD}">${esc(s.value)}</text><text x="${sx + 14}" y="305" class="b" font-size="11" fill="${C.muted}">${esc(s.label)}</text></g>`
    sx += w + 10; return g
  }).join('')
  const roles = `<g clip-path="url(#rc)">${data.roles.map((r, i) => `<g class="role${i}"><text x="346" y="148" class="m" font-size="19" font-weight="600" fill="${C.coralD}">${esc(r)}</text><rect class="cov${i}" x="344" y="128" width="540" height="28" fill="${C.bg}"/></g>`).join('')}</g>`
  const orbit = ['⚛', '⬢', '◆', '●'].map((_, i) => { const a = (i / 4) * Math.PI * 2; return `<circle cx="${165 + Math.cos(a) * 128}" cy="${165 + Math.sin(a) * 128}" r="${[7, 5, 6, 4][i]}" fill="${[C.coral, C.peach2, C.coralD, C.ink][i]}"/>` }).join('')
  const body = `${card(W, H)}
  <defs><clipPath id="av"><circle cx="165" cy="165" r="92"/></clipPath><clipPath id="rc"><rect x="340" y="124" width="540" height="36"/></clipPath>
  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="${C.peach2}"/></pattern></defs>
  <rect x="2" y="2" width="896" height="326" rx="21" fill="url(#dots)" opacity=".55"/>
  <path class="blob" d="M60 175c0-70 52-128 118-128s122 50 122 120-50 128-118 128S60 245 60 175z" fill="${C.peach}"/>
  <circle cx="165" cy="165" r="112" fill="none" stroke="${C.coral}" stroke-width="2.5" stroke-dasharray="6 9" class="spin"/>
  <g class="spinr">${orbit}</g>
  <circle cx="165" cy="165" r="98" fill="${C.white}"/>
  <image href="${img('avatar.jpg')}" x="73" y="73" width="184" height="184" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>
  <g transform="translate(232 230)"><circle r="22" fill="${C.white}" stroke="${C.line}"/><text class="wave" x="-11" y="8" font-size="22">👋</text></g>
  <text x="346" y="58" class="m" font-size="14" fill="${C.muted}">~/github <tspan fill="${C.coralD}">$</tspan> whoami</text>
  <text x="342" y="110" class="d" font-size="56" font-weight="800" fill="${C.ink}" letter-spacing="-2">${esc(data.name)}</text>
  <path class="sq" d="M346 122c40-10 70 8 110 0s80-10 120 0 80 8 120-2" fill="none" stroke="${C.coral}" stroke-width="4" stroke-linecap="round"/>
  ${roles}
  ${facts}
  ${stats}
  <text x="872" y="40" text-anchor="end" class="h" font-size="22" fill="${C.coralD}" transform="rotate(-4 872 40)">hi there!</text>`
  write('01-header', svg(W, H, css, body, ['display', 'body', 'hand']))
}

/* ── 2. about (code editor) ── */
function about() {
  const W = 900, lines = data.about, lh = 30, top = 92, H = top + lines.length * lh + 40
  const T = 16, per = 0.7
  const css = `
    .ln{opacity:.35}
    ${lines.map((l, i) => {
      const s = ((0.6 + i * per) / T) * 100, e = ((0.6 + i * per + per * 0.9) / T) * 100
      return `@keyframes ty${i}{0%,${s.toFixed(2)}%{transform:translateX(0)}${e.toFixed(2)}%,90%{transform:translateX(830px)}96%,100%{transform:translateX(0)}}.ty${i}{animation:ty${i} ${T}s steps(30,end) infinite}`
    }).join('')}
    .caret{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
    .note{animation:bob 3s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}@keyframes bob{to{transform:translateY(-6px) rotate(-2deg)}}`
  const color = (k) => (k === 'const' ? '#FF9E85' : k.trim() ? '#FFD3C2' : '#F5E9E4')
  const rows = lines.map(([k, v], i) => {
    const y = top + i * lh
    const val = v.replace(/"([^"]*)"/g, '\u0001$1\u0002')
    const parts = val.split(/(\u0001[^\u0002]*\u0002)/).map((p) => p.startsWith('\u0001') ? `<tspan fill="#9BE0A8">"${esc(p.slice(1, -1))}"</tspan>` : esc(p)).join('')
    return `<text x="70" y="${y}" class="m ln" font-size="14" fill="#F5E9E4" text-anchor="end">${i + 1}</text>
      <text x="92" y="${y}" class="m" font-size="16" fill="#F5E9E4"><tspan fill="${color(k)}" font-weight="700">${esc(k)}</tspan>${parts}</text>
      <g clip-path="url(#ed)"><rect class="ty${i}" x="88" y="${y - 20}" width="790" height="28" fill="${C.code}"/></g>`
  }).join('')
  const body = `${card(W, H, C.code)}
  <defs><clipPath id="ed" clipPathUnits="userSpaceOnUse"><rect x="84" y="50" width="${W - 100}" height="${H - 60}"/></clipPath></defs>
  <rect x="1" y="1" width="${W - 2}" height="48" rx="22" fill="#3A2A26"/><rect x="1" y="30" width="${W - 2}" height="20" fill="#3A2A26"/>
  <circle cx="30" cy="25" r="7" fill="${C.coral}"/><circle cx="52" cy="25" r="7" fill="${C.peach2}"/><circle cx="74" cy="25" r="7" fill="#F5E9E4"/>
  <rect x="104" y="12" width="168" height="38" rx="10" fill="${C.code}"/><text x="122" y="37" class="m" font-size="14" fill="#F5E9E4">about-anjali.js</text>
  ${rows}
  <g class="note"><rect x="${W - 230}" y="${H - 70}" width="200" height="44" rx="14" fill="${C.coral}"/><text x="${W - 130}" y="${H - 42}" text-anchor="middle" class="b" font-size="15" font-weight="700" fill="${C.white}">npm run hire-me ✦</text></g>`
  write('02-about', svg(W, H, css, body))
}

/* ── 3. tech stack ── */
function stack() {
  const W = 900, rowH = 54, top = 92, H = top + data.stack.length * rowH + 6
  const tones = [[C.coral, C.white], [C.white, C.ink], [C.peach2, C.ink], [C.ink, C.peach]]
  let k = 0
  const rows = data.stack.map((r, i) => {
    const y = top + i * rowH
    let x = 190
    const chips = r.items.map((it, j) => {
      const [f, c] = tones[(i + j) % tones.length]
      const ch = chip(0, 0, it, { size: 14, fill: f, color: c, h: 34, pad: 16 })
      const g = `<g transform="translate(${x} ${y - 24})"><g class="pop" style="animation-delay:${0.15 + (k++) * 0.05}s"><g class="bob" style="animation-delay:-${(j * 0.7) % 3}s"><rect x="1" y="3" width="${ch.w}" height="34" rx="17" fill="${C.ink}" opacity=".08"/>${ch.svg}${f === C.white ? `<rect width="${ch.w}" height="34" rx="17" fill="none" stroke="${C.line}" stroke-width="2"/>` : ''}</g></g></g>`
      x += ch.w + 10; return g
    }).join('')
    return `<text x="36" y="${y}" class="d" font-size="17" font-weight="700" fill="${C.ink}">${esc(r.label)}</text><line x1="36" y1="${y + 12}" x2="160" y2="${y + 12}" stroke="${C.peach2}" stroke-width="2" stroke-dasharray="4 5"/>${chips}`
  }).join('')
  const css = `
    .pop{transform-box:fill-box;transform-origin:center;opacity:0;animation:pop .6s cubic-bezier(.3,1.6,.5,1) forwards}
    @keyframes pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}
    .bob{animation:bob 3.2s ease-in-out infinite alternate}@keyframes bob{to{transform:translateY(-3px)}}`
  const body = `${card(W, H)}
  <text x="36" y="52" class="d" font-size="28" font-weight="800" fill="${C.ink}">My toolbox</text>
  <text x="200" y="50" class="h" font-size="22" fill="${C.coralD}" transform="rotate(-3 200 50)">things I build with</text>
  ${rows}`
  write('03-stack', svg(W, H, css, body, ['display', 'body', 'hand']))
}

/* ── 4. project cards ── */
function projects() {
  data.projects.forEach((p, i) => {
    const W = 440, H = 250
    const lines = wrap(p.text, 13.5, 196).slice(0, 4)
    const titleSize = Math.min(23, Math.floor(200 / (p.title.length * 0.6)))
    let tag = p.tag.toUpperCase(); while (tw(tag, 11) * 1.3 > 122 && tag.length > 4) tag = tag.slice(0, -1)
    if (tag !== p.tag.toUpperCase()) tag = tag.trim() + '…'
    let x = 216
    const chips = p.tech.map((t) => { const c = chip(x, 206, t, { size: 11.5, fill: C.peach, h: 24, pad: 10 }); if (x + c.w > W - 14) return ''; x += c.w + 6; return c.svg }).join('')
    const css = `
      .shine{animation:shine 5s ease-in-out infinite;animation-delay:${i * 0.6}s}
      @keyframes shine{0%,60%{transform:translateX(-260px)}100%{transform:translateX(260px)}}
      .up{opacity:0;animation:up .7s ease forwards}@keyframes up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
      .arr{animation:nudge 1.8s ease-in-out infinite}@keyframes nudge{50%{transform:translate(3px,-3px)}}`
    const body = `${card(W, H, C.white)}
    <defs><clipPath id="s${i}"><rect x="18" y="44" width="182" height="188" rx="12"/></clipPath>
    <linearGradient id="g${i}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <rect x="18" y="18" width="182" height="214" rx="12" fill="${C.peach}"/>
    <circle cx="32" cy="31" r="4.5" fill="${C.coral}"/><circle cx="46" cy="31" r="4.5" fill="${C.white}"/><circle cx="60" cy="31" r="4.5" fill="${C.white}"/>
    <g clip-path="url(#s${i})"><image href="${img(p.file + '.jpg')}" x="18" y="44" width="182" height="188" preserveAspectRatio="xMidYMin slice"/><rect class="shine" x="18" y="44" width="120" height="188" fill="url(#g${i})"/></g>
    <g class="up" style="animation-delay:.1s"><rect x="216" y="22" width="34" height="22" rx="11" fill="${C.peach}"/><text x="233" y="37" text-anchor="middle" class="d" font-size="12" font-weight="800" fill="${C.coralD}">0${i + 1}</text>
    <text x="258" y="37" class="b" font-size="11" font-weight="700" fill="${C.coralD}" letter-spacing="1">${esc(tag)}</text></g>
    <text x="216" y="76" class="d up" style="animation-delay:.2s" font-size="${titleSize}" font-weight="800" fill="${C.ink}" letter-spacing="-.5">${esc(p.title)}</text>
    <g class="up" style="animation-delay:.3s">${lines.map((l, k) => `<text x="216" y="${104 + k * 19}" class="b" font-size="13.5" fill="${C.muted}">${esc(l)}</text>`).join('')}</g>
    <g class="up" style="animation-delay:.4s">${chips}</g>
    <g class="arr"><circle cx="${W - 30}" cy="30" r="14" fill="${C.ink}"/><path d="M${W - 35} 35l10-10M${W - 33} 25h8v8" stroke="${C.peach}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`
    write(`04-project-${i + 1}`, svg(W, H, css, body))
  })
}

/* ── 5. journey timeline ── */
function journey() {
  const W = 900, H = 280, n = data.journey.length, colW = (W - 72) / n
  const cx = (i) => 36 + colW * i + colW / 2
  const x1 = cx(0), x2 = cx(n - 1)
  const css = `
    .road{stroke-dasharray:${x2 - x1};stroke-dashoffset:${x2 - x1};animation:draw 2.2s .3s ease forwards}@keyframes draw{to{stroke-dashoffset:0}}
    .dot{transform-box:fill-box;transform-origin:center;opacity:0;animation:pop .5s cubic-bezier(.3,1.6,.5,1) forwards}
    @keyframes pop{from{opacity:0;transform:scale(0)}to{opacity:1;transform:scale(1)}}
    .up{opacity:0;animation:up .7s ease forwards}@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    .walk{animation:walk 7s ease-in-out infinite alternate}@keyframes walk{from{transform:translateX(0)}to{transform:translateX(${x2 - x1}px)}}
    .pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2s ease-out infinite}@keyframes pulse{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(2.4)}}`
  const items = data.journey.map((j, i) => {
    const x = cx(i), d = 0.4 + i * 0.45
    const title = wrap(j.title, 15.5, colW - 24)
    const ty = 156
    return `${i === 0 ? `<circle class="pulse" cx="${x}" cy="112" r="12" fill="${C.coral}"/>` : ''}<circle class="dot" style="animation-delay:${d}s" cx="${x}" cy="112" r="11" fill="${i === 0 ? C.coral : C.white}" stroke="${C.coral}" stroke-width="4"/>
      <g class="up" style="animation-delay:${d + 0.15}s" text-anchor="middle">
        <text x="${x}" y="80" class="h" font-size="21" fill="${C.coralD}">${esc(j.when)}</text>
        ${title.map((t, k) => `<text x="${x}" y="${ty + k * 20}" class="d" font-size="15.5" font-weight="800" fill="${C.ink}">${esc(t)}</text>`).join('')}
        <text x="${x}" y="${ty + title.length * 20 + 6}" class="b" font-size="14" font-weight="700" fill="${C.ink}">${esc(j.org)}</text>
        <text x="${x}" y="${ty + title.length * 20 + 26}" class="b" font-size="12.5" fill="${C.muted}">${esc(j.note)}</text></g>`
  }).join('')
  const body = `${card(W, H)}
  <text x="36" y="46" class="d" font-size="24" font-weight="800" fill="${C.ink}">The story so far</text>
  <line x1="${x1}" y1="112" x2="${x2}" y2="112" stroke="${C.peach2}" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
  <line class="road" x1="${x1}" y1="112" x2="${x2}" y2="112" stroke="${C.coral}" stroke-width="4" stroke-linecap="round"/>
  ${items}
  <g class="walk"><circle cx="${x1}" cy="112" r="5" fill="${C.ink}"/></g>
  <text x="${W - 36}" y="${H - 20}" text-anchor="end" class="b" font-size="12" fill="${C.muted}">newest first · certificates &amp; documents on the portfolio</text>`
  write('05-journey', svg(W, H, css, body, ['display', 'body', 'hand']))
}

/* ── 6. certificates marquee ── */
function certs() {
  const W = 900, H = 150
  let x = 0
  const one = data.certs.map((c) => { const ch = chip(x, 0, '✓  ' + c, { size: 14, fill: C.white, h: 40, pad: 18 }); const g = `<g>${ch.svg}<rect x="${x}" y="0" width="${ch.w}" height="40" rx="20" fill="none" stroke="${C.peach2}" stroke-width="2"/></g>`; x += ch.w + 14; return g }).join('')
  const span = x
  const css = `.mq{animation:mq ${Math.round(span / 45)}s linear infinite}@keyframes mq{to{transform:translateX(-${span}px)}}
    .mq2{animation:mq2 ${Math.round(span / 38)}s linear infinite}@keyframes mq2{from{transform:translateX(-${span}px)}to{transform:translateX(0)}}`
  const body = `${card(W, H, C.tint)}
  <defs><clipPath id="cl"><rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="20"/></clipPath>
  <linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="${C.tint}"/><stop offset=".08" stop-color="${C.tint}" stop-opacity="0"/><stop offset=".92" stop-color="${C.tint}" stop-opacity="0"/><stop offset="1" stop-color="${C.tint}"/></linearGradient></defs>
  <text x="36" y="40" class="d" font-size="22" font-weight="800" fill="${C.ink}">Certificates &amp; wins</text>
  <g clip-path="url(#cl)"><g transform="translate(0 62)"><g class="mq">${one}<g transform="translate(${span} 0)">${one}</g></g></g></g>
  <rect x="2" y="56" width="${W - 4}" height="52" fill="url(#fade)"/>
  <text x="${W - 36}" y="${H - 18}" text-anchor="end" class="b" font-size="12" fill="${C.muted}">verify links on the portfolio</text>`
  write('06-certs', svg(W, H, css, body))
}

/* ── 7. contributions (real data from github.com) ── */
async function contributions() {
  const cache = path.join(DIR, 'contributions.json')
  let days
  try {
    const res = await fetch(`https://github.com/users/${data.username}/contributions`, { headers: { 'User-Agent': 'profile-cards' } })
    const html = await res.text()
    const ids = Object.fromEntries([...html.matchAll(/data-date="([^"]+)" id="(contribution-day-component-[^"]+)"/g)].map((m) => [m[2], m[1]]))
    const lvl = Object.fromEntries([...html.matchAll(/id="(contribution-day-component-[^"]+)" data-level="(\d)"/g)].map((m) => [m[1], +m[2]]))
    days = [...html.matchAll(/for="(contribution-day-component-[^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)].map((m) => {
      const c = /^(\d+) contribution/.exec(m[2]); return { date: ids[m[1]], count: c ? +c[1] : 0, level: lvl[m[1]] ?? 0 }
    }).filter((d) => d.date).sort((a, b) => a.date.localeCompare(b.date))
    if (days.length < 300) throw new Error('unexpected page')
    fs.writeFileSync(cache, JSON.stringify(days))
  } catch (e) {
    console.log('  ! using cached contributions:', e.message)
    days = JSON.parse(fs.readFileSync(cache, 'utf8'))
  }
  const total = days.reduce((a, d) => a + d.count, 0)
  const active = days.filter((d) => d.count).length
  const byMonth = {}; days.forEach((d) => { const m = d.date.slice(0, 7); byMonth[m] = (byMonth[m] || 0) + d.count })
  const best = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0]
  const bestLabel = best ? new Date(best[0] + '-01T00:00:00Z').toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—'
  const W = 900, H = 250, cell = 12, gapc = 3, y0 = 84
  const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay()
  const cols = Math.ceil((days.length + first) / 7), x0 = Math.round((W - cols * (cell + gapc) + gapc) / 2)
  const fills = [C.peach, '#FFC2AE', '#FF9E85', C.coral, C.coralD]
  const cells = days.map((d, i) => {
    const idx = i + first, col = Math.floor(idx / 7), row = idx % 7
    return `<rect class="c" style="animation-delay:${(col * 0.035 + row * 0.02).toFixed(2)}s" x="${x0 + col * (cell + gapc)}" y="${y0 + row * (cell + gapc)}" width="${cell}" height="${cell}" rx="3" fill="${fills[d.count ? Math.max(1, d.level) : 0]}"/>`
  }).join('')
  const css = `.c{transform-box:fill-box;transform-origin:center;opacity:0;animation:pop .45s ease forwards}
    @keyframes pop{from{opacity:0;transform:scale(.2)}to{opacity:1;transform:scale(1)}}
    .up{opacity:0;animation:up .7s 1.8s ease forwards}@keyframes up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`
  const body = `${card(W, H)}
  <text x="${x0}" y="46" class="d" font-size="24" font-weight="800" fill="${C.ink}">${total} contributions <tspan fill="${C.coralD}">in the last year</tspan></text>
  ${cells}
  <g class="up"><text x="${x0}" y="${H - 22}" class="b" font-size="13" fill="${C.muted}">${active} active days · busiest month: <tspan font-weight="700" fill="${C.ink}">${esc(bestLabel)}</tspan></text>
  <text x="${W - 150}" y="${H - 22}" class="b" font-size="12" fill="${C.muted}" text-anchor="end">less</text>
  ${fills.map((f, i) => `<rect x="${W - 142 + i * 17}" y="${H - 33}" width="13" height="13" rx="3" fill="${f}"/>`).join('')}
  <text x="${W - 50}" y="${H - 22}" class="b" font-size="12" fill="${C.muted}">more</text></g>`
  write('07-contributions', svg(W, H, css, body))
}

/* ── 8. link buttons + footer ── */
function links() {
  data.links.forEach((l, i) => {
    const W = 210, H = 56
    const css = `.sh{animation:sh 4s ease-in-out infinite;animation-delay:${i * 0.5}s}@keyframes sh{0%,70%{transform:translateX(-120px)}100%{transform:translateX(240px)}}`
    const body = `<defs><clipPath id="k"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28"/></clipPath><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28" fill="${i === 0 ? C.coral : C.white}" stroke="${i === 0 ? C.coral : C.peach2}" stroke-width="2"/>
    <g clip-path="url(#k)"><rect class="sh" x="0" y="0" width="80" height="${H}" fill="url(#g)"/></g>
    <text x="${W / 2}" y="35" text-anchor="middle" class="d" font-size="18" font-weight="800" fill="${i === 0 ? C.white : C.ink}">${esc(l.label)} ↗</text>`
    write(`08-link-${l.file}`, svg(W, H, css, body, ['display']))
  })
  const W = 900, H = 70
  const css = `.beat{transform-box:fill-box;transform-origin:center;animation:beat 1.4s ease-in-out infinite}@keyframes beat{15%,45%{transform:scale(1.25)}30%{transform:scale(1)}}`
  write('09-footer', svg(W, H, css, `<text x="${W / 2}" y="44" text-anchor="middle" class="h" font-size="28" fill="${C.coralD}">thanks for stopping by <tspan class="beat">♥</tspan> let's build something together</text>`, ['hand']))
}

console.log('Rendering profile cards…')
header(); about(); stack(); projects(); journey(); certs()
await contributions()
links()
console.log('Done →', OUT)
