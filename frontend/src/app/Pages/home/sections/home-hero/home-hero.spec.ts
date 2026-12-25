import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { HomeHero } from './home-hero';

describe('HomeHero', () => {
  let component: HomeHero;
  let fixture: ComponentFixture<HomeHero>;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeHero],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeHero);
    component = fixture.componentInstance;
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  const submit = (value: string) => {
    component.onTrackingInput(value);
    component.track(new Event('submit'));
  };

  it('should open the tracking page for a code', () => {
    submit('  abc123  ');
    expect(navigate).toHaveBeenCalledWith(['/track', 'abc123']);
  });

  it('should accept the whole tracking link', () => {
    submit('http://localhost:4200/track/abc123?ref=sms');
    expect(navigate).toHaveBeenCalledWith(['/track', 'abc123']);
  });

  it('should accept the link from the trip email', () => {
    submit('http://localhost:4200/tracking/abc123');
    expect(navigate).toHaveBeenCalledWith(['/track', 'abc123']);
  });

  it('should ask for a code when the box is empty', () => {
    submit('   ');
    expect(navigate).not.toHaveBeenCalled();
    expect(component.trackingError()).toBe('Enter your tracking code or link.');
  });

  it('should focus the tracking box from Track a Delivery', () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('.track-form input');
    input.scrollIntoView = vi.fn();
    component.focusTracking();
    expect(document.activeElement).toBe(input);
  });
});
