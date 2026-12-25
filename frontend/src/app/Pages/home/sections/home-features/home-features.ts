import { Component } from '@angular/core';

@Component({
  selector: 'app-home-features',
  templateUrl: './home-features.html',
  styleUrl: './home-features.css',
})
export class HomeFeatures {
  readonly features = [
    {
      icon: 'bi-map',
      title: 'Live map',
      text: 'See where each truck is and how fast it is moving, updated as it drives.',
      points: ['Positions update without refreshing', 'Every active truck on one map'],
    },
    {
      icon: 'bi-bell',
      title: 'Automatic alerts',
      text: 'Get told about speeding and trucks entering restricted zones the moment it happens.',
      points: ['Speeding above 90 km/h', 'Restricted zone entry'],
    },
    {
      icon: 'bi-bezier2',
      title: 'Trips and stops',
      text: 'Plan multi-stop trips, then follow each stop from arrival to proof of delivery.',
      points: ['Ordered stops for every trip', 'Arrival time logged at each stop'],
    },
  ];
}
