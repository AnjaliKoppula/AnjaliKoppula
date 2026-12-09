// One-time helper: samples profile/assets/avatar.jpg into a small colour grid
// (profile/assets/avatar-grid.json) that render.mjs turns into pixel squares.
// Needs `sharp` only when you change the photo:  npm i sharp && node profile/prep-avatar.cjs
const path = require('path')
const fs = require('fs')
const sharp = require(process.env.SHARP_PATH || 'sharp')
const N = 24
;(async () => {
  const src = path.join(__dirname, 'assets', 'avatar.jpg')
  const { data } = await sharp(src).resize(N, N, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const grid = []
  for (let y = 0; y < N; y++) {
    const row = []
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 3
      row.push('#' + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join(''))
    }
    grid.push(row)
  }
  fs.writeFileSync(path.join(__dirname, 'assets', 'avatar-grid.json'), JSON.stringify({ n: N, grid }))
  console.log('avatar-grid.json written', N + 'x' + N)
})()
