import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-hero',
  imports: [RouterLink],
  templateUrl: './home-hero.html',
  styleUrl: './home-hero.css',
})
export class HomeHero {
  private readonly router = inject(Router);
  private readonly trackingInput = viewChild<ElementRef<HTMLInputElement>>('trackingInput');
  private readonly illustration = viewChild<ElementRef<SVGSVGElement>>('illustration');

  readonly trackingCode = signal('');
  readonly trackingError = signal<string | null>(null);

  constructor() {
    // the truck moves with SVG animation: hold it still for users who ask for less motion
    afterNextRender(() => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const svg = this.illustration()?.nativeElement;
      svg?.setCurrentTime(2.8);
      svg?.pauseAnimations();
    });
  }

  focusTracking(): void {
    const input = this.trackingInput()?.nativeElement;
    if (!input) return;
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input.focus({ preventScroll: true });
  }

  onTrackingInput(value: string): void {
    this.trackingCode.set(value);
    this.trackingError.set(null);
  }

  // accepts the code itself or the whole tracking link
  track(event: Event): void {
    event.preventDefault();
    const value = this.trackingCode().trim();
    // links can come as /track/<code> or, from the email, /tracking/<code>
    const fromLink = value.match(/\/track(?:ing)?\/([^/?#\s]+)/);
    const token = fromLink ? fromLink[1] : value;

    if (!token) {
      this.trackingError.set('Enter your tracking code or link.');
      return;
    }
    this.router.navigate(['/track', token]);
  }
}
