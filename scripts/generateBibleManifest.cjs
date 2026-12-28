const fs = require('fs')
const path = require('path')
const crypto = require('crypto')


function fileHash(filePath) {
  return crypto
    .createHash('sha1')
    .update(fs.readFileSync(filePath))
    .digest('hex')
}

function walkBible(bibleDir, folder) {
  const chapters = []

  if (!fs.existsSync(bibleDir)) {
    return chapters
  }

  const books = fs.readdirSync(bibleDir, { withFileTypes: true })
    .filter(d => d.isDirectory())

  for (const book of books) {
    const bookDir = path.join(bibleDir, book.name)

    const files = fs.readdirSync(bookDir)
      .filter(f => f.endsWith('.json'))
      .sort(
        (a, b) =>
          Number(a.replace('.json', '')) -
          Number(b.replace('.json', ''))
      )

    for (const file of files) {
      const chapter = Number(file.replace('.json', ''))
      if (!Number.isFinite(chapter)) continue

      const fullPath = path.join(bookDir, file)

      chapters.push({
        key: `${book.name}/${chapter}`,
        bookSlug: book.name.toLowerCase(),
        chapter,
        path: `${folder}/${book.name}/${file}`,
        hash: fileHash(fullPath)
      })
    }
  }

  return chapters
}

for (const folder of ['bible', 'bible-en']) {
  const publicDir = path.join(__dirname, '..', 'public', 'content', folder)
  const docsDir = path.join(__dirname, '..', 'docs', 'content', folder)
  const manifest = {
    generatedAt: new Date().toISOString(),
    chapters: walkBible(publicDir, folder),
  }

  for (const dir of [publicDir, docsDir]) {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8')
  }
  console.log(`${folder}: ${manifest.chapters.length} chapters indexed`)
}
