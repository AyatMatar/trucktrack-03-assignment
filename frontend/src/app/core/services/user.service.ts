import { Service, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserRole } from '../models/auth.models';
import { UserResponse, DriverResponse} from '../models/user.models';

@Service()
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Users`;

  getAll(): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(this.apiUrl);
  }

  search(term: string): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(`${this.apiUrl}/search`, { params: { searchTerm: term } });
  }

  changeRole(id: number, role: UserRole): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.apiUrl}/${id}/role`, JSON.stringify(role), {
      headers: new HttpHeaders({ 'Content-Type': 'application/json' }),
    });
  }

  changeStatus(id: number, isActive: boolean): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.apiUrl}/${id}/status`, isActive);
  }

   getDrivers(): Observable<DriverResponse[]> {
    return this.http.get<DriverResponse[]>(
      `${environment.apiUrl}/Drivers`
    );
  }
}
