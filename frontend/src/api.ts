export const sample =
  localStorage.workspace === 'sample' || (!localStorage.workspace && location.search.includes('sample'))
if (sample) localStorage.workspace = 'sample'
export async function request(path: string, data?: unknown, id?: string) {
  const response = await fetch('/api/v1/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Workspace': sample ? 'sample' : 'personal',
      Authorization: `Bearer ${sessionStorage.token || ''}`,
      ...(id ? { 'Idempotency-Key': id } : {}),
    },
    body: JSON.stringify(data),
  })
  if (response.status === 401) {
    sessionStorage.removeItem('token')
    throw Error('Sign in')
  }
  if (!response.ok) throw Error((await response.json()).error)
  return path === 'csv' ? response.text() : response.json()
}
export function download(name: string, value: string) {
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(new Blob([value], { type: 'text/plain' }))
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000)
}
