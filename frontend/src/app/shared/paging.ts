// Page numbers for a pager: first, last and the pages around the current one. 0 marks a gap.
export function pageList(current: number, total: number): number[] {
  const result: number[] = [];
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - current) <= 1) {
      result.push(p);
    } else if (result[result.length - 1] !== 0) {
      result.push(0);
    }
  }
  return result;
}
