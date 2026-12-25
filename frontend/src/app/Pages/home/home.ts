import { Component, DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';
import { HomeHero } from './sections/home-hero/home-hero';
import { HomeStrip } from './sections/home-strip/home-strip';
import { HomeFeatures } from './sections/home-features/home-features';
import { HomeBenefits } from './sections/home-benefits/home-benefits';
import { HomeCta } from './sections/home-cta/home-cta';

@Component({
  imports: [HomeHero, HomeStrip, HomeFeatures, HomeBenefits, HomeCta],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => this.revealOnScroll());
  }

  // sections fade in the first time they scroll into view; inline styles so it
  // works across the section components and never hides content without the script
  private revealOnScroll(): void {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }

    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>('.reveal')];
    for (const el of items) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(28px)';
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          observer.unobserve(el);
          el.style.transition = 'opacity 0.7s ease-out, transform 0.7s ease-out';
          el.style.transitionDelay = `${el.dataset['delay'] ?? 0}ms`;
          el.style.opacity = '1';
          el.style.transform = 'none';
          // afterwards the element goes back to its own hover transitions
          setTimeout(() => {
            el.style.transition = '';
            el.style.transitionDelay = '';
            el.style.transform = '';
          }, 900 + Number(el.dataset['delay'] ?? 0));
        }
      },
      { threshold: 0.15 },
    );
    items.forEach((el) => observer.observe(el));
    this.destroyRef.onDestroy(() => observer.disconnect());
  }
}
