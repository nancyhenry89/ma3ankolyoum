type NoteSummary = { title: string; rows: [label: string, value: string | number][] }

const colors = [
  { ink: '#17634f', fill: '#e6f5ec' },
  { ink: '#295b81', fill: '#e8f2fc' },
  { ink: '#774271', fill: '#f7eaf3' },
  { ink: '#825819', fill: '#fcf3dd' },
  { ink: '#534487', fill: '#f0ecfb' },
]

export async function renderSpiritualNotesImage(options: {
  language: 'ar' | 'en'
  date: string
  summaries: NoteSummary[]
}) {
  const { language, date, summaries } = options
  const arabic = language === 'ar'
  const font = '"Noto Sans Arabic", system-ui, sans-serif'

  // Wait briefly for the app font. The system font can render the same layout offline.
  if (document.fonts) {
    const sample = summaries.map(summary => summary.title).join(' ')
    let deadline: number | undefined
    try {
      await Promise.race([
        Promise.all([document.fonts.load(`500 28px ${font}`, sample), document.fonts.load(`700 34px ${font}`, sample)]),
        new Promise<void>(resolve => { deadline = window.setTimeout(resolve, 1800) }),
      ])
    } catch { /* Use the system fallback if the web font is unavailable. */ }
    finally { window.clearTimeout(deadline) }
  }

  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 840
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image canvas unavailable')
  const ctx = context

  function surface(x: number, y: number, width: number, height: number, radius: number, color: string | CanvasGradient) {
    ctx.beginPath()
    ctx.moveTo(x + radius, y)
    ctx.arcTo(x + width, y, x + width, y + height, radius)
    ctx.arcTo(x + width, y + height, x, y + height, radius)
    ctx.arcTo(x, y + height, x, y, radius)
    ctx.arcTo(x, y, x + width, y, radius)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }

  function text(value: string | number, x: number, y: number, width: number, color: string,
    size: number, weight: 500 | 700, align: CanvasTextAlign) {
    ctx.direction = typeof value === 'number' ? 'ltr' : arabic ? 'rtl' : 'ltr'
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.font = `${weight} ${size}px ${font}`
    ctx.fillText(String(value), x, y, width)
  }

  const start = arabic ? 'right' : 'left'
  const end = arabic ? 'left' : 'right'
  ctx.fillStyle = '#edf3f6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const header = ctx.createLinearGradient(32, 32, 1048, 186)
  header.addColorStop(0, '#173748')
  header.addColorStop(1, '#1a5e58')
  surface(32, 32, 1016, 154, 28, header)
  const headerStart = arabic ? 1008 : 72
  text(arabic ? 'ملخص النوتة الروحية' : 'Spiritual Notes Summary', headerStart, 88, 900, '#fff', 49, 700, start)
  text(date, headerStart, 142, 900, '#d3eee7', 29, 500, start)

  summaries.forEach((summary, index) => {
    const daily = index < 3
    const column = daily ? index : index - 3
    const count = daily ? 3 : 2
    const width = (1016 - (count - 1) * 16) / count
    const x = 32 + (arabic ? count - column - 1 : column) * (width + 16)
    const y = daily ? 207 : 499
    const left = x + 22
    const right = x + width - 22
    const startX = arabic ? right : left
    const endX = arabic ? left : right
    const { ink, fill } = colors[index]

    surface(x, y, width, 272, 24, '#fff')
    surface(x + 10, y + 10, width - 20, 64, 16, fill)
    text(summary.title, startX, y + 43, width - 44, ink, 33, 700, start)

    summary.rows.forEach(([label, value], row) => {
      const middle = y + 109 + row * 58
      if (row > 0) {
        ctx.fillStyle = '#e4edf1'
        ctx.fillRect(left, middle - 30, right - left, 2)
      }
      text(label, startX, middle, (width - 54) * .55, '#334c5b', 27, 500, start)
      text(value, endX, middle, (width - 54) * .45, '#172f3d', 32, 700, end)
    })
  })

  text(arabic ? 'معًا كل يوم' : 'Together Every Day', arabic ? 1048 : 32, 803, 500, '#3a5b64', 24, 700, start)
  return canvas
}
