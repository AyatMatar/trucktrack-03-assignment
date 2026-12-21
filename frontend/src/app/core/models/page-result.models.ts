export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
export interface ListQuery {
  page: number;
  pagesize: number;          // كان pageSize
  searchTerm?: string;       // كان search
  sortBy?: string;
  sortDescending?: boolean;
  status?: string;
  type?: string;
  customerId?: number | null;
}