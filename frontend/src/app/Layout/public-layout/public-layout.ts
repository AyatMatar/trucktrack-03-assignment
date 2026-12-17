import { Component, inject, DOCUMENT, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PublicHeader } from '../public-header/public-header';
import { PublicFooter } from '../public-footer/public-footer';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, PublicHeader, PublicFooter],
  templateUrl: './public-layout.html',
})
export class PublicLayout implements OnInit, OnDestroy {
  private document = inject(DOCUMENT);
  private links: HTMLLinkElement[] = [];

  private styles = [
    'site/vendor/bootstrap/css/bootstrap.min.css',
    'site/vendor/bootstrap-icons/bootstrap-icons.css',
    // 'site/vendor/aos/aos.css',
    'site/vendor/fontawesome-free/css/all.min.css',
    'site/vendor/glightbox/css/glightbox.min.css',
    'site/vendor/swiper/swiper-bundle.min.css',
    'site/css/main.css',
  ];

  ngOnInit(): void {
    for (const href of this.styles) {
      let link = this.document.head.querySelector<HTMLLinkElement>(`link[rel="stylesheet"][href="${href}"]`);
      if (!link) {
        link = this.document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        this.document.head.appendChild(link);
      }
      this.links.push(link);
    }
  }

  ngOnDestroy(): void {
    this.links.forEach((link) => link.remove());
  }
}
