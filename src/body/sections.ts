/**
 * A weight and its machine's result are one record, which opens from two lists: the address says from which one
 * the user comes, and where to go back.
 */
export function sectionOf(pathname: string) {
  return pathname.startsWith('/body/machines')
    ? ({ name: 'machines', list: '/body/machines', items: '/body/machines' } as const)
    : ({ name: 'weights', list: '/body', items: '/body/weights' } as const)
}
