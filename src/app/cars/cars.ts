import {HttpClient} from '@angular/common/http';
import {Component, HostListener, inject} from '@angular/core';
import {ReactiveFormsModule, FormGroup, FormControl, Validators} from '@angular/forms';
import {CommonModule} from '@angular/common';
import {environment} from '../../environments/environment';

@Component({
    selector: 'app-cars',
    imports: [ReactiveFormsModule, CommonModule],
    templateUrl: './cars.html',
    styleUrl: './cars.css',
})
export class Cars {
    private errorTimer: any;

    http = inject(HttpClient);
    cars: any = [];
    mainImgStyle = {};
    orderImgStyle = {};

    hasError: boolean = false;
    isLoading: boolean = true;
    isContentVisible: boolean = false;

    carsFilter: { active: boolean; name: string }[] = [];

    // --- PAGINATION VARIABLES ---
    currentPage: number = 1;
    itemsPerPage: number = 10;
    totalItems: number = 0;
    totalPages: number = 0;
    pagesArray: (number | string)[] = [];
    limitOptions: number[] = [10, 20, 50, 100];

    currentFilterName: string = '';

    orderForm = new FormGroup({
        car_id: new FormControl('', Validators.required),
        car: new FormControl('', Validators.required),
        name: new FormControl('', Validators.required),
        phone: new FormControl('', [Validators.required, Validators.minLength(10)]),
        /*car_id: new FormControl(''),
        car: new FormControl(''),
        name: new FormControl(''),
        phone: new FormControl(''),*/
    });

    @HostListener('document:scroll', ['$event'])
    onscroll() {
        const offsetRight = -576 + window.scrollY * 0.12;
        this.mainImgStyle = {right: offsetRight + 'px'};
    }

    @HostListener('document:mousemove', ['$event'])
    onMouseMove(e: MouseEvent) {
        this.orderImgStyle = {
            transform:
                'translate3d(' +
                (e.clientX * 0.12) / 8 +
                'px, ' +
                (e.clientY * 0.12) / 8 +
                'px, 0px)',
        };
    }

    ngOnInit() {
        this.getBrands();
        this.getCars('', 1, 10);
    }

    getBrands() {
        this.http.get(`${environment.apiUrl}/cars/brands`)
            // this.http.get('http://localhost:3000/api/cars/brands')
            .subscribe({
                next: (brands: any) => {
                    this.carsFilter = [];

                    this.carsFilter.push({active: true, name: 'All Brands'});

                    brands.forEach((brand: string) => {
                        this.carsFilter.push({active: false, name: brand});
                    });

                },
                error: (err) => {
                    console.error('Error fetching brands:', err);
                }
            });
    }

    getCars(filter: string, page: number = 1, limit: number = 10) {
        this.hasError = false;
        this.isContentVisible = false;
        this.currentFilterName = filter;

        // Scroll to top of the list when page changes
        if (page !== this.currentPage && !this.isLoading) {
            document.getElementById('cars-content')?.scrollIntoView({behavior: 'smooth'});
        }

        if (this.errorTimer) {
            clearTimeout(this.errorTimer);
        }

        // Request parameters
        const params: any = {
            page: page.toString(),
            limit: limit.toString()
        };

        if (filter && filter !== 'All Brands') {
            params.filter = filter;
        }

        const httpPromise = this.http
            // .get('http://localhost:3000/api/cars', { params })
            .get(`${environment.apiUrl}/cars`, {params})
            .toPromise();

        const minDelayPromise = new Promise(resolve => setTimeout(resolve, 300));

        this.errorTimer = setTimeout(() => {
            if (this.isLoading) {
                this.isLoading = false;
                this.hasError = true;
                this.cars = [];
                console.error('Request timed out after 5 seconds.');
            }
        }, 5000);

        this.isLoading = true;

        Promise.all([httpPromise, minDelayPromise])
            .then(([response, _]) => {
                clearTimeout(this.errorTimer);
                const res = response as any;

                /*if (res && res.data) {
                  this.cars = res.data;

                  // Metadata from backend
                  this.totalItems = res.meta.totalItems;
                  this.totalPages = res.meta.totalPages;
                  this.currentPage = res.meta.currentPage;
                  this.itemsPerPage = res.meta.itemsPerPage;

                  this.generatePageArray();
                } else {
                  this.cars = [];
                }*/

                if (res && res.data) {
                    this.cars = res.data;
                    this.totalItems = res.meta.totalItems;
                    this.totalPages = res.meta.totalPages;
                    this.currentPage = res.meta.currentPage;
                    this.itemsPerPage = res.meta.itemsPerPage;

                    this.generatePageArray();
                } else {
                    this.cars = [];
                }

                this.isLoading = false;
                setTimeout(() => this.isContentVisible = true, 50);
            })
            .catch(err => {
                clearTimeout(this.errorTimer);
                if (this.isLoading) {
                    this.hasError = true;
                    this.isLoading = false;
                    this.isContentVisible = false;
                    this.cars = [];
                }
            });

    }

    // Generate page numbers array (e.g., [1, 2, 3, 4, 5])
    generatePageArray() {
        this.pagesArray = [];
        for (let i = 1; i <= this.totalPages; i++) {
            this.pagesArray.push(i);
        }
    }

    // Change Page
    changePage(newPage: number) {
        if (newPage < 1 || newPage > this.totalPages || newPage === this.currentPage) return;
        this.getCars(this.currentFilterName, newPage, this.itemsPerPage);
    }

    // Change items limit per page
    changeLimit(event: Event) {
        const target = event.target as HTMLSelectElement;
        const newLimit = parseInt(target.value, 10);
        this.getCars(this.currentFilterName, 1, newLimit);
    }

    changeFilter(filter: any, carsContent: HTMLElement) {
        this.carsFilter.forEach((el) => (el.active = false));
        filter.active = true;

        this.isContentVisible = false;

        setTimeout(() => {
            this.isLoading = true;
            // Reset to page 1 on filter change
            this.getCars(filter.name, 1, this.itemsPerPage);
        }, 150);

        carsContent.scrollIntoView({behavior: 'instant'});
    }

    isError(fieldName: string) {
        const control = this.orderForm.get(fieldName);
        return !!(control?.invalid && (control?.dirty || control?.touched));
    }

    selectCar(car: any) {
        // Патчим форму: ID в скрытое поле, Название в видимое
        this.orderForm.patchValue({
            car: car.title,
            car_id: car.id
        });
        // Скролл к форме
        document.getElementById('order')?.scrollIntoView({behavior: 'smooth'});
    }

    sendOrder() {

        if (this.orderForm.valid) {

            const payload = {
                car_id: this.orderForm.value.car_id,
                name: this.orderForm.value.name,
                phone: this.orderForm.value.phone
            };

            this.http
                .post(`${environment.apiUrl}/order`, this.orderForm.value)
                // .post('http://localhost:3000/api/order', this.orderForm.value)
                .subscribe({
                    next: (response: any) => {
                        alert(response.message);
                        this.orderForm.reset();
                    },
                    error: (response: any) => {
                        alert(response.error.message || 'Error occurred');
                        console.error(response);
                    },
                });

        }
    }
}

// 128 (click)="this.orderForm.get('car')?.setValue(car.title)"