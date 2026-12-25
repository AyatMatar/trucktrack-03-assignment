import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
  });

  it('should show every section of the landing page', () => {
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('#hero h1')?.textContent).toContain('Real-time truck tracking');
    expect(page.querySelectorAll('app-home-strip .item').length).toBe(4);
    expect(page.querySelectorAll('#features .card').length).toBe(3);
    expect(page.querySelectorAll('#benefits .fact').length).toBe(4);
    expect(page.querySelector('app-home-cta h2')?.textContent).toContain('Start tracking');
  });

  it('should send Get Started to the login page', () => {
    const hero = fixture.nativeElement.querySelector('app-home-hero a.btn-main');
    const cta = fixture.nativeElement.querySelector('app-home-cta a.btn-light');
    expect(hero.getAttribute('href')).toBe('/login');
    expect(cta.getAttribute('href')).toBe('/login');
  });
});
