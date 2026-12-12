import { mkdir, readFile, writeFile } from 'node:fs/promises'
const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/fraunces',
  '@fontsource-variable/outfit',
]
const notices = (
  await Promise.all(
    packages.map(
      async (name) => name + '\n\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8')),
    ),
  )
).join('\n\n')
await writeFile('NOTICES.txt', notices)
const game = await readFile('dist/index.html', 'utf8')
const standalone = game.replace(
  '</body>',
  () => '<div hidden>' + notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</div>\n</body>',
)
await writeFile('dist/index.html', standalone)
await writeFile('Abyssal Garden.html', standalone)
await mkdir('docs', { recursive: true })
await writeFile('docs/index.html', standalone)
await writeFile('docs/.nojekyll', '')
