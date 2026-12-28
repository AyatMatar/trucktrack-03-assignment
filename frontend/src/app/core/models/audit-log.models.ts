export interface AuditLogItem {
  id: number;
  userId: number | null;
  userName: string;
  userRole: string;
  action: string;
  httpMethod: string;
  path: string;
  entityName: string | null;
  entityId: string | null;
  details: string | null;
  statusCode: number;
  ipAddress: string | null;
  timestamp: string;
}

export interface AuditLogQuery {
  page: number;
  pageSize: number;
  userId?: number;
  action?: string;
  from?: string;
  to?: string;
  search?: string;
}
