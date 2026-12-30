import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TruckService } from '../../../core/services/truck.service';
import { Trucks } from './trucks';

describe('Trucks', () => {
  let component: Trucks;
  let fixture: ComponentFixture<Trucks>;
  const truckService = {
    getPage: vi.fn().mockReturnValue(
      of({ items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0 }),
    ),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    uploadImage: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [Trucks],
      providers: [{ provide: TruckService, useValue: truckService }],
    }).compileComponents();

    fixture = TestBed.createComponent(Trucks);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should create a truck', () => {
    truckService.create.mockReturnValue(
      of({
        id: 1,
        plateNumber: '22-10000',
        model: 'Volvo FH',
        capacityTons: 18,
        status: 'Available',
        photoUrl: '',
      }),
    );
    component.form.setValue({
      plateNumber: '22-10000',
      model: 'Volvo FH',
      capacityTons: 18,
      status: 'Available',
    });

    component.saveTruck();

    expect(truckService.create).toHaveBeenCalledWith({
      plateNumber: '22-10000',
      model: 'Volvo FH',
      capacityTons: 18,
      status: 'Available',
      photoUrl: null,
    });
  });
});
