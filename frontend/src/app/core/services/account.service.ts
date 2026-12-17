import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  ChangePasswordRequest,
  CreateAccountRequest,
  CreateAccountResponse,
} from '../models/account.models';

@Service()
export class AccountService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/Auth`;

  createAccount(request: CreateAccountRequest) {
    return this.http.post<CreateAccountResponse>(`${this.baseUrl}/accounts`, request);
  }

  changePassword(request: ChangePasswordRequest) {
    return this.http.post<void>(`${this.baseUrl}/change-password`, request);
  }
}
