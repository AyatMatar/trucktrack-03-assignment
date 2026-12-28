import { MyTripStatus } from '../../core/services/my-trip.service';

// how each trip status is shown on the driver pages (cards, badges and filters)
export const TRIP_STATUS_VIEW: Record<MyTripStatus, { label: string; icon: string; tone: string }> = {
  Planned: { label: 'Coming up', icon: 'bi-calendar', tone: 'upcoming' },
  Dispatched: { label: 'Coming up', icon: 'bi-calendar', tone: 'upcoming' },
  InTransit: { label: 'On the road', icon: 'bi-geo-alt-fill', tone: 'road' },
  Delivered: { label: 'Delivered', icon: 'bi-truck', tone: 'delivered' },
  Completed: { label: 'Completed', icon: 'bi-check2', tone: 'completed' },
  Cancelled: { label: 'Cancelled', icon: 'bi-x-lg', tone: 'cancelled' },
};
