import { Component, DOCUMENT, OnDestroy, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ProfileResponse } from '../../../core/models/profile.models';
import { ProfileService } from '../../../core/services/profile.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  imports: [ReactiveFormsModule, DatePipe],
  selector: 'app-profile',
  styleUrl: './profile.css',
  templateUrl: './profile.html',
})
export class Profile implements OnInit, OnDestroy {
  private readonly toast = inject(ToastService);
  private fb = inject(FormBuilder);
  private profileService = inject(ProfileService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private document = inject(DOCUMENT);
  private addedLinks: HTMLLinkElement[] = [];

  profile = signal<ProfileResponse | null>(null);
  loading = signal(false);
  saving = signal(false);
  uploading = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
    phoneNumber: ['', [Validators.required, Validators.maxLength(30)]],
    licenceNumber: ['', Validators.maxLength(100)],
    licenceExpiry: [''],
  });

  ngOnInit(): void {
    this.loadStyles();
    if (this.isBrowser) this.loadProfile();
  }

  ngOnDestroy(): void {
    this.addedLinks.forEach((link) => link.remove());
  }

  // same styles the dashboard layout loads, only added if they are not already on the page
  private loadStyles(): void {
    for (const href of ['dashboard/css/app.css', 'site/vendor/bootstrap-icons/bootstrap-icons.css']) {
      if (this.document.head.querySelector(`link[rel="stylesheet"][href="${href}"]`)) continue;
      const link = this.document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      this.document.head.appendChild(link);
      this.addedLinks.push(link);
    }
  }

  get isDriver(): boolean {
    return this.profile()?.role === 'Driver';
  }

  // small icon shown next to the role name (display only)
  get roleIcon(): string {
    const icons: Record<string, string> = {
      Admin: 'bi-shield-check',
      Dispatcher: 'bi-headset',
      Driver: 'bi-truck',
    };
    return icons[this.profile()?.role ?? ''] ?? 'bi-person';
  }

  // "Khaled Haddad" -> "KH", shown when there is no photo
  get initials(): string {
    return (this.profile()?.fullName ?? '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join('');
  }

  cancel(): void {
    const profile = this.profile();
    if (profile) this.fillForm(profile);
    this.error.set('');
  }

  photoError = signal(false);

  get photoSrc(): string | null {
    return this.photoError() ? null : this.profileService.photoSrc(this.profile()?.photoUrl ?? null);
  }

  loadProfile(): void {
    this.loading.set(true);
    this.error.set('');

    this.profileService
      .getMyProfile()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (profile) => this.fillForm(profile),
        error: () => this.error.set('Failed to load your profile.'),
      });
  }

  save(): void {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);

    const value = this.form.getRawValue();

    this.profileService
      .updateMyProfile({...value,licenceNumber: value.licenceNumber || null,licenceExpiry: value.licenceExpiry || null,})
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (profile) => {this.fillForm(profile);this.toast.success('Profile saved.');},
        error: (err) => this.toast.error(err.error?.detail ?? 'Could not save your profile.'),
      });
  }

  uploadPhoto(input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    this.error.set('');

    this.profileService
      .uploadPhoto(file)
      .pipe(finalize(() => {this.uploading.set(false);input.value = '';}),)
      .subscribe({
        next: (res) => {
          this.photoError.set(false);
          this.profile.update((p) => (p ? { ...p, photoUrl: res.photoUrl } : p));
          this.toast.success('Photo updated.');
        },
        error: (err) => this.toast.error(err.error?.detail ?? 'Could not upload the photo.'),
      });
  }

  private fillForm(profile: ProfileResponse): void {
    this.profile.set(profile);
    this.form.reset({
      fullName: profile.fullName,
      email: profile.email,
      phoneNumber: profile.phoneNumber,
      licenceNumber: profile.licenceNumber ?? '',
      licenceExpiry: profile.licenceExpiry?.slice(0, 10) ?? '',
    });

    // licence fields are required for drivers only
    const required = profile.role === 'Driver' ? [Validators.required] : [];
    this.form.controls.licenceNumber.setValidators([...required, Validators.maxLength(100)]);
    this.form.controls.licenceExpiry.setValidators(required);
    this.form.controls.licenceNumber.updateValueAndValidity();
    this.form.controls.licenceExpiry.updateValueAndValidity();
  }
}
