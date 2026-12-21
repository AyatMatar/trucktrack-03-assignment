import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TripDetails } from './trip-details';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

describe('TripDetails', () => {
  let component: TripDetails;
  let fixture: ComponentFixture<TripDetails>;

  beforeEach(async () => {
   await TestBed.configureTestingModule({
  imports: [TripDetails],
  providers: [
    provideHttpClient(),
    provideHttpClientTesting(),
    provideRouter([]),
  ],
}).compileComponents();

    fixture = TestBed.createComponent(TripDetails);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
