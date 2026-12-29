export function englishBookName(book: string) {
  return book.replace(/^(\d)(?=\D)/, '$1 ').replace(/([a-z])([A-Z])/g, '$1 $2')
}

export function englishBibleLabel(...labels: unknown[]) {
  for (const value of labels) {
    if (typeof value !== 'string') continue
    const label = value.trim()
    if (label && !/\p{Script=Arabic}/u.test(label)) return label
  }
  return ''
}
