import { LABEL } from './constants'
import { WORKSPACE } from '../../shared/constants'
export const sample =
  localStorage.workspace === WORKSPACE.sample ||
  new URLSearchParams(location.search).has(WORKSPACE.sample)
if (sample) localStorage.workspace = WORKSPACE.sample
export async function request(path: string, data?: unknown, id?: string) {
  const response = await fetch('/api/v1/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Workspace': sample ? WORKSPACE.sample : WORKSPACE.personal,
      Authorization: `Bearer ${sessionStorage.token || ''}`,
      ...(id ? { 'Idempotency-Key': id } : {}),
    },
    body: JSON.stringify(data),
  })
  if (response.status === 401) {
    sessionStorage.removeItem('token')
    throw Error(LABEL.signIn)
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
