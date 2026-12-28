export function englishBookName(book: string) {
  return book.replace(/^(\d)(?=\D)/, '$1 ').replace(/([a-z])([A-Z])/g, '$1 $2')
}
