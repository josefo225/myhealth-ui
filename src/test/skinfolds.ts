import type { MethodInfo, Session } from '../skinfolds/types.ts'
import { FOLDS } from '../skinfolds/types.ts'
import { jsonResponse } from './api.ts'
import { answerRecords } from './records.ts'

/** What `GET /skinfold-methods` answers. */
export const methods: MethodInfo[] = [
  {
    method: 'JACKSON_POLLOCK_3',
    maleFolds: ['chestMm', 'abdomenMm', 'thighMm'],
    femaleFolds: ['tricepsMm', 'suprailiacMm', 'thighMm'],
  },
  { method: 'JACKSON_POLLOCK_7', maleFolds: [...FOLDS], femaleFolds: [...FOLDS] },
]

/** The backend's answer to a GET of /skinfold-methods, of /skinfolds, or of one of them. */
export const answerSkinfolds = (stored: Session[], url: URL): Response =>
  url.pathname.endsWith('/skinfold-methods')
    ? jsonResponse(200, methods)
    : answerRecords(stored, url, 'skinfold.notFound')
