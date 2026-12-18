import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateTrip } from './create-trip';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('CreateTrip', () => {
  let component: CreateTrip;
  let fixture: ComponentFixture<CreateTrip>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateTrip],
      providers: [ provideHttpClient(), provideHttpClientTesting(),],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateTrip);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
