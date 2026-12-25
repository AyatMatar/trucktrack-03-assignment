import { Component } from '@angular/core';

// the band of four highlights right under the hero
@Component({
  selector: 'app-home-strip',
  templateUrl: './home-strip.html',
  styleUrl: './home-strip.css',
})
export class HomeStrip {
  readonly items = [
    { icon: 'bi-map', title: 'Live map', text: 'Every truck, every moment' },
    { icon: 'bi-bell', title: 'Automatic alerts', text: 'Speeding and restricted zones' },
    { icon: 'bi-check2', title: 'Proof of delivery', text: 'Receiver name and photo, time-stamped' },
    { icon: 'bi-link-45deg', title: 'Public tracking link', text: 'Share one link, no login needed' },
  ];
}
