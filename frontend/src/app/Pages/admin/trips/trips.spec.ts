import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Trips } from './trips';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('Trips', () => {
  let component: Trips;
  let fixture: ComponentFixture<Trips>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Trips],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Trips);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
