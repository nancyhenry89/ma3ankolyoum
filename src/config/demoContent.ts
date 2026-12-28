export function demoContent(path: string) {
  return import.meta.env.DEV && import.meta.env.MODE === 'ma3an-demo'
    ? `${import.meta.env.BASE_URL}ma3an-demo/${path}`
    : undefined
}
