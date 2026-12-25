import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PublicHeader } from './public-header';
import { AuthService } from '../../core/services/auth.service';

describe('PublicHeader', () => {
  let fixture: ComponentFixture<PublicHeader>;

  const authService = {
    getToken: vi.fn(),
    getRole: vi.fn(),
  };

  async function render(token: string | null, role: string | null) {
    authService.getToken.mockReturnValue(token);
    authService.getRole.mockReturnValue(role);

    await TestBed.configureTestingModule({
      imports: [PublicHeader],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }],
    }).compileComponents();

    fixture = TestBed.createComponent(PublicHeader);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const links = () =>
    [...fixture.nativeElement.querySelectorAll('#navmenu a')].map((a: HTMLElement) =>
      a.textContent?.trim(),
    );

  it('should show Login when nobody is logged in', async () => {
    await render(null, null);
    expect(links()).toEqual(['Home', 'About', 'Features', 'Contact', 'Login']);
  });

  it('should send a driver back to My trips', async () => {
    await render('token', 'Driver');
    expect(links()).toEqual(['Home', 'About', 'Features', 'Contact', 'My trips']);
    expect(fixture.componentInstance.workspace()?.link).toBe('/my-trips');
  });

  it('should send admins and dispatchers to the dashboard', async () => {
    await render('token', 'Dispatcher');
    expect(links()).toEqual(['Home', 'About', 'Features', 'Contact', 'Dashboard']);
    expect(fixture.componentInstance.workspace()?.link).toBe('/admin');
  });
});
