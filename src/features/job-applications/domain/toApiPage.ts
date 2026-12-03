// People count pages from 1; the API counts them from 0.
export function toApiPage(page: number): number {
  return page - 1;
}
