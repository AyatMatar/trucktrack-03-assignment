import { HttpParams } from '@angular/common/http';

export function toHttpParams(q: object): HttpParams {
  let params = new HttpParams();
  for (const [k, v] of Object.entries(q)) {
    if (v !== '' && v !== null && v !== undefined) params = params.set(k, String(v));
  }
  return params;
}