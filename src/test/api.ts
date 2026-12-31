import { vi } from 'vitest'

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

/** Answers every call to the API with `answer`: a status and its JSON body. */
export function mockApi(answer: (url: URL) => [status: number, body: unknown]) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input) => jsonResponse(...answer(new URL(String(input)))))
}
