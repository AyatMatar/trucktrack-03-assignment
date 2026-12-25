import { Component } from '@angular/core';

@Component({
  selector: 'app-home-benefits',
  templateUrl: './home-benefits.html',
  styleUrl: './home-benefits.css',
})
export class HomeBenefits {
  readonly reasons = [
    {
      title: 'Built on a record you can trust',
      text: 'Every position, stop arrival and proof of delivery is saved with its time.',
    },
    {
      title: 'Customers see progress, not promises',
      text: 'Share a public tracking link with no login and no app to install.',
    },
    {
      title: 'Problems surface early',
      text: 'Speeding and restricted zones raise an alert while the truck is still on the road.',
    },
  ];

  // facts about how TruckTrack works, not marketing figures
  readonly facts = [
    { value: '24', unit: '/7', text: 'live visibility across every truck on the road' },
    { value: '0', unit: '', text: 'logins required for customers to follow a delivery' },
    { value: '90', unit: ' km/h', text: 'speed above which an alert is raised automatically' },
    { value: '24', unit: ' h', text: 'the tracking link stays open after a trip is completed' },
  ];
}
