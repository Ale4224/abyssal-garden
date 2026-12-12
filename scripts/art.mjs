import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('src/art', { recursive: true })
const src = (name) => sharp('image-sources/' + name + '.png')
const save = (img, name, quality = 91) =>
  img.webp({ quality, alphaQuality: 94, effort: 5 }).toFile('src/art/' + name + '.webp')

for (const name of ['reef', 'ruins', 'abyss']) await save(src(name), name, 92)
await save(src('jelly').resize({ height: 1000 }), 'jelly', 94)
const icons = [
  [5, 0, 305, 311],
  [310, 0, 316, 309],
  [627, 0, 307, 309],
  [936, 0, 318, 306],
  [0, 312, 319, 292],
  [320, 311, 300, 292],
  [621, 310, 317, 296],
  [939, 307, 315, 304],
  [0, 610, 320, 283],
  [323, 610, 280, 294],
  [626, 615, 302, 281],
  [938, 611, 316, 292],
  [0, 894, 318, 350],
  [320, 906, 297, 330],
  [620, 898, 313, 339],
  [939, 909, 315, 332],
]
const animals = [
  [0, 2, 411, 383],
  [413, 3, 436, 385],
  [850, 2, 404, 379],
  [10, 400, 399, 423],
  [409, 431, 422, 355],
  [832, 420, 422, 367],
  [0, 838, 395, 406],
  [396, 829, 460, 424],
  [856, 812, 398, 442],
]
for (const [sheet, boxes, prefix] of [
  ['icons', icons, 'i'],
  ['fauna', animals, 'pet'],
]) {
  for (const [i, [left, top, width, height]] of boxes.entries()) {
    await save(
      src(sheet)
        .extract({ left, top, width, height })
        .resize({ width: 230, height: 230, fit: 'contain', background: '#00000000' }),
      prefix + i,
    )
  }
}
