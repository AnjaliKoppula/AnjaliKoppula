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
const C = { bg: '#0D1117', tint: '#10151D', peach: '#1B2230', peach2: '#2A3342', coral: '#FF8066', coralD: '#FF9A6B', amber: '#FFB347', ink: '#E6EDF3', muted: '#8B949E', line: '#232A35', white: '#151B24', code: '#0A0D12' }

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

/* ── 1. header: her photo assembles from flying pixels, ringed by her weekly activity ── */
function header(days) {
  const W = 900, H = 340, cx = 178, cy = 170, PR = 96
  const T = 11 // seconds per loop
  const cycle = 12, n = data.roles.length, slot = 100 / n
  const roleCss = data.roles.map((_, i) => {
    const a = (i * slot).toFixed(2), b = (i * slot + slot * 0.55).toFixed(2), c = ((i + 1) * slot - 2).toFixed(2), d = ((i + 1) * slot).toFixed(2)
    return `@keyframes r${i}{0%,${a}%{opacity:0}${(+a + 0.01).toFixed(2)}%{opacity:1}${c}%{opacity:1}${d}%,100%{opacity:0}}
      @keyframes t${i}{0%,${a}%{transform:translateX(0)}${b}%,100%{transform:translateX(520px)}}
      .role${i}{animation:r${i} ${cycle}s infinite}.cov${i}{animation:t${i} ${cycle}s steps(26,end) infinite}`
  }).join('')

  // pixel squares sampled from her photo
  const { n: G, grid } = JSON.parse(fs.readFileSync(path.join(DIR, 'assets/avatar-grid.json'), 'utf8'))
  const cell = (PR * 2) / G
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let px = ''
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const X = cx - PR + x * cell, Y = cy - PR + y * cell
    if (Math.hypot(X + cell / 2 - cx, Y + cell / 2 - cy) > PR - 1) continue
    const ang = rnd() * Math.PI * 2, dist = 150 + rnd() * 260
    const dx = Math.round(Math.cos(ang) * dist), dy = Math.round(Math.sin(ang) * dist * 0.7)
    const delay = (rnd() * 0.9).toFixed(2)
    px += `<rect class="px" style="--x:${dx}px;--y:${dy}px;animation-delay:${delay}s" x="${X.toFixed(1)}" y="${Y.toFixed(1)}" width="${(cell - 1).toFixed(1)}" height="${(cell - 1).toFixed(1)}" rx="1.2" fill="${grid[y][x]}"/>`
  }

  // activity ring: one bar per week of her real contributions
  const weeks = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7).reduce((a, d) => a + d.count, 0))
  const wk = weeks.slice(-52), max = Math.max(1, ...wk)
  const bars = wk.map((v, i) => {
    const a = -Math.PI / 2 + (i / wk.length) * Math.PI * 2
    const len = 5 + (v / max) * 22
    const r0 = PR + 13
    const col = v === 0 ? '#2A3342' : v / max < 0.34 ? '#5FBF6F' : v / max < 0.67 ? C.amber : C.coral
    const x1 = cx + Math.cos(a) * r0, y1 = cy + Math.sin(a) * r0, x2 = cx + Math.cos(a) * (r0 + len), y2 = cy + Math.sin(a) * (r0 + len)
    return `<line class="bar" style="animation-delay:${(1.2 + i * 0.02).toFixed(2)}s" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>`
  }).join('')

  // tech badges on a dotted orbit (counter-rotated so the labels stay upright)
  const OR = PR + 52
  const badges = [['⚛', '#61DAFB'], ['JS', '#F7DF1E'], ['N', '#7EE2A8'], ['DB', '#4DB33D'], ['RN', '#9CB8FF'], ['TS', '#3178C6']].map(([t, col], i, arr) => {
    const a = (i / arr.length) * Math.PI * 2 - Math.PI / 2
    const x = cx + Math.cos(a) * OR, y = cy + Math.sin(a) * OR
    return `<g class="keep" style="transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#151B24" stroke="${C.line}"/><text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" class="m" font-size="11.5" font-weight="700" fill="${col}">${t}</text></g>`
  }).join('')

  const css = `
    .px{opacity:0;animation:px ${T}s cubic-bezier(.2,.8,.2,1) infinite}
    @keyframes px{0%{opacity:0;transform:translate(var(--x),var(--y)) scale(.5)}8%{opacity:1}34%{transform:none;opacity:1}58%{transform:none;opacity:1}66%,100%{transform:none;opacity:0}}
    .photo{opacity:0;animation:photo ${T}s ease infinite}
    @keyframes photo{0%,52%{opacity:0}64%,90%{opacity:1}98%,100%{opacity:0}}
    .scan{opacity:0;animation:scan ${T}s linear infinite}
    @keyframes scan{0%,50%{opacity:0;transform:translateY(0)}52%{opacity:.9}64%{opacity:.9;transform:translateY(${PR * 2}px)}66%,100%{opacity:0;transform:translateY(${PR * 2}px)}}
    .bar{transform-box:fill-box;transform-origin:center;opacity:0;animation:bar .5s ease forwards}
    @keyframes bar{from{opacity:0;transform:scale(.2)}to{opacity:1;transform:scale(1)}}
    .orbit{transform-origin:${cx}px ${cy}px;animation:spin 40s linear infinite}
    .keep{animation:spin 40s linear infinite reverse}
    .arc{transform-origin:${cx}px ${cy}px;animation:spin 9s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    .glow{animation:glow 4s ease-in-out infinite alternate}@keyframes glow{to{opacity:.5}}
    .up{opacity:0;animation:up .8s ease forwards}@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    .caret{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
    ${roleCss}`

  const facts = data.facts.map((f, i) => `<g class="up" style="animation-delay:${0.9 + i * 0.15}s"><rect x="352" y="${187 + i * 26}" width="9" height="9" rx="2" fill="${[C.coral, C.amber, '#7EE2A8'][i % 3]}"/><text x="370" y="${196 + i * 26}" class="b" font-size="14.5" fill="${C.ink}">${esc(f)}</text></g>`).join('')
  let sx = 352
  const stats = data.stats.map((s, i) => {
    const g = `<g class="up" style="animation-delay:${1.4 + i * 0.12}s"><text x="${sx}" y="300" class="d" font-size="26" font-weight="800" fill="${C.ink}">${esc(s.value)}</text><text x="${sx}" y="318" class="m" font-size="10.5" fill="${C.muted}">${esc(s.label)}</text></g>`
    sx += Math.max(84, tw(s.value, 26) + 34); return g
  }).join('')
  const roles = `<g clip-path="url(#rc)">${data.roles.map((r, i) => `<g class="role${i}"><text x="352" y="146" class="m" font-size="18" font-weight="600" fill="${C.amber}">${esc(r)}<tspan class="caret" fill="${C.amber}"> ▌</tspan></text><rect class="cov${i}" x="350" y="126" width="520" height="28" fill="${C.bg}"/></g>`).join('')}</g>`

  const body = `${card(W, H)}
  <defs>
    <clipPath id="rc"><rect x="346" y="122" width="520" height="36"/></clipPath>
    <clipPath id="ph"><circle cx="${cx}" cy="${cy}" r="${PR}"/></clipPath>
    <radialGradient id="halo"><stop offset="0" stop-color="${C.coral}" stop-opacity=".30"/><stop offset=".6" stop-color="${C.amber}" stop-opacity=".08"/><stop offset="1" stop-color="${C.bg}" stop-opacity="0"/></radialGradient>
    <linearGradient id="arcg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.coral}"/><stop offset=".6" stop-color="${C.amber}"/><stop offset="1" stop-color="#C9E86B"/></linearGradient>
    <linearGradient id="scang" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${C.amber}" stop-opacity="0"/><stop offset="1" stop-color="${C.amber}" stop-opacity=".9"/></linearGradient>
    <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="#1A202A" stroke-width="1"/></pattern>
  </defs>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="21" fill="url(#grid)" opacity=".7"/>
  <circle class="glow" cx="${cx}" cy="${cy}" r="${PR + 75}" fill="url(#halo)"/>
  <circle cx="${cx}" cy="${cy}" r="${OR}" fill="none" stroke="#2A3342" stroke-width="1.5" stroke-dasharray="1.5 7" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="${PR}" fill="#11161E"/>
  ${bars}
  <g clip-path="url(#ph)"><image class="photo" href="${img('avatar.jpg')}" x="${cx - PR}" y="${cy - PR}" width="${PR * 2}" height="${PR * 2}" preserveAspectRatio="xMidYMid slice"/>
  <rect class="scan" x="${cx - PR}" y="${cy - PR - 18}" width="${PR * 2}" height="18" fill="url(#scang)"/></g>
  ${px}
  <circle class="arc" cx="${cx}" cy="${cy}" r="${PR + 5}" fill="none" stroke="url(#arcg)" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * (PR + 5) * 0.72).toFixed(0)} 999"/>
  <g class="orbit">${badges}</g>
  <text x="352" y="62" class="m" font-size="14" fill="${C.muted}">~/github <tspan fill="${C.coral}">$</tspan> whoami</text>
  <text x="348" y="112" class="d" font-size="54" font-weight="800" fill="${C.ink}" letter-spacing="-1.5">${esc(data.name)}</text>
  ${roles}
  ${facts}
  <line x1="352" y1="266" x2="${W - 40}" y2="266" stroke="${C.line}"/>
  ${stats}
  <g class="up" style="animation-delay:1.9s"><rect x="${W - 196}" y="22" width="170" height="30" rx="15" fill="#161B22" stroke="${C.line}"/><circle cx="${W - 178}" cy="37" r="4.5" fill="#3FB950"/><text x="${W - 166}" y="42" class="m" font-size="12" fill="${C.ink}">open to opportunities</text></g>`
  write('01-header', svg(W, H, css, body))
}

/* ── 2. about: chat-style intro ── */
function about() {
  const W = 900
  const msgs = data.chat
  // layout bubbles
  let y = 98
  const T = 18
  const out = msgs.map((m, i) => {
    const size = 15, maxW = 520
    const lines = wrap(m.text, size, maxW)
    const bw = Math.min(maxW, Math.max(...lines.map((l) => tw(l, size)))) + 34, bh = lines.length * 22 + 20
    const me = m.from !== 'visitor'
    const x = me ? 92 : W - 40 - bw
    const start = 0.5 + i * 1.1, s = (start / T) * 100, e = ((start + 0.4) / T) * 100
    const g = `<style>@keyframes m${i}{0%,${s.toFixed(1)}%{opacity:0;transform:translateY(12px) scale(.96)}${e.toFixed(1)}%,92%{opacity:1;transform:none}97%,100%{opacity:0}}.m${i}{animation:m${i} ${T}s ease infinite;transform-box:fill-box;transform-origin:${me ? 'left' : 'right'} bottom}</style>
    <g class="m${i}">
      ${me && (i === 0 || msgs[i - 1].from === 'visitor') ? `<clipPath id="ca${i}"><circle cx="58" cy="${y + bh - 18}" r="18"/></clipPath><image href="${img('avatar.jpg')}" x="40" y="${y + bh - 36}" width="36" height="36" clip-path="url(#ca${i})"/>` : ''}
      <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="18" fill="${me ? '#1A212C' : C.coral}" stroke="${me ? C.line : 'none'}"/>
      ${lines.map((l, k) => `<text x="${x + 17}" y="${y + 26 + k * 22}" class="b" font-size="${size}" fill="${me ? C.ink : '#1B0F0C'}" font-weight="${me ? 500 : 700}">${esc(l)}</text>`).join('')}
    </g>`
    const avY = y + bh - 36
    y += bh + 12
    return { g, avY, me }
  })
  const H = y + 64
  const typingStart = 0.5 + msgs.length * 1.1
  const ts = (typingStart / T) * 100
  const css = `
    .dotty{animation:dotty 1.2s ease-in-out infinite}@keyframes dotty{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}
    .typing{opacity:0;animation:typing ${T}s ease infinite}@keyframes typing{0%,${ts.toFixed(1)}%{opacity:0}${(ts + 2).toFixed(1)}%,92%{opacity:1}97%,100%{opacity:0}}
    .live{animation:live 2s ease-in-out infinite}@keyframes live{50%{opacity:.4}}`
  const body = `${card(W, H)}
  <rect x="1" y="1" width="${W - 2}" height="64" rx="22" fill="#151A22"/><rect x="1" y="44" width="${W - 2}" height="22" fill="#151A22"/>
  <line x1="1" y1="65" x2="${W - 1}" y2="65" stroke="${C.line}"/>
  <defs><clipPath id="hd"><circle cx="48" cy="33" r="18"/></clipPath></defs>
  <image href="${img('avatar.jpg')}" x="30" y="15" width="36" height="36" clip-path="url(#hd)"/>
  <circle class="live" cx="62" cy="47" r="5" fill="#3FB950" stroke="#151A22" stroke-width="2"/>
  <text x="80" y="30" class="d" font-size="16" font-weight="800" fill="${C.ink}">${esc(data.name)}</text>
  <text x="80" y="48" class="m" font-size="11.5" fill="#3FB950">online · usually replies in a commit</text>
  <text x="${W - 36}" y="38" text-anchor="end" class="m" font-size="11" fill="${C.muted}" letter-spacing="2">ABOUT ME</text>
  ${out.map((o) => o.g).join('')}
  <g class="typing"><rect x="92" y="${y}" width="74" height="40" rx="20" fill="#1A212C" stroke="${C.line}"/>
  ${[0, 1, 2].map((k) => `<circle class="dotty" style="animation-delay:${k * 0.18}s" cx="${114 + k * 15}" cy="${y + 20}" r="4.5" fill="${C.muted}"/>`).join('')}</g>`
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
    <rect x="18" y="18" width="182" height="214" rx="12" fill="${C.peach}"/><rect x="1" y="1" width="6" height="${H - 2}" rx="3" fill="${[C.coral, C.amber, '#7EE2A8', '#9CB8FF', C.coral, C.amber][i]}"/>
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
async function loadDays() {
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
  return days
}

function contributions(days) {
  const total = days.reduce((a, d) => a + d.count, 0)
  const active = days.filter((d) => d.count).length
  const byMonth = {}; days.forEach((d) => { const m = d.date.slice(0, 7); byMonth[m] = (byMonth[m] || 0) + d.count })
  const best = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0]
  const bestLabel = best ? new Date(best[0] + '-01T00:00:00Z').toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : '—'
  const W = 900, H = 250, cell = 12, gapc = 3, y0 = 84
  const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay()
  const cols = Math.ceil((days.length + first) / 7), x0 = Math.round((W - cols * (cell + gapc) + gapc) / 2)
  const fills = ['#161B22', '#5C2B22', '#A8452F', C.coral, C.amber]
  const cells = days.map((d, i) => {
    const idx = i + first, col = Math.floor(idx / 7), row = idx % 7
    return `<rect class="c" style="animation-delay:${(col * 0.035 + row * 0.02).toFixed(2)}s" x="${x0 + col * (cell + gapc)}" y="${y0 + row * (cell + gapc)}" width="${cell}" height="${cell}" rx="3" fill="${fills[d.count ? Math.max(1, d.level) : 0]}"/>`
  }).join('')
  const css = `.c{opacity:0;animation:drop .5s cubic-bezier(.3,1.5,.5,1) forwards}
    @keyframes drop{from{opacity:0;transform:translateY(-40px)}to{opacity:1;transform:none}}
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
    <text x="${W / 2}" y="35" text-anchor="middle" class="d" font-size="18" font-weight="800" fill="${i === 0 ? '#1B0F0C' : C.ink}">${esc(l.label)} ↗</text>`
    write(`08-link-${l.file}`, svg(W, H, css, body, ['display']))
  })
  const W = 900, H = 70
  const css = `.beat{transform-box:fill-box;transform-origin:center;animation:beat 1.4s ease-in-out infinite}@keyframes beat{15%,45%{transform:scale(1.25)}30%{transform:scale(1)}}`
  write('09-footer', svg(W, H, css, `<text x="${W / 2}" y="44" text-anchor="middle" class="h" font-size="28" fill="${C.coralD}">thanks for stopping by <tspan class="beat">♥</tspan> let's build something together</text>`, ['hand']))
}

console.log('Rendering profile cards…')
const days = await loadDays()
header(days); about(); stack(); projects(); journey(); certs()
contributions(days)
links()
console.log('Done →', OUT)
