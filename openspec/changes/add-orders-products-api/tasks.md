## 1. Dependencies and configuration

- [x] 1.1 Install `@nestjs/typeorm`, `typeorm`, `mysql2`, and `@nestjs/config`
- [x] 1.2 Add `ConfigModule.forRoot({ isGlobal: true })` to `AppModule` to load `.env`
- [x] 1.3 Configure `TypeOrmModule.forRootAsync` using `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` from env (MySQL driver, `synchronize: true` for local dev)

## 2. Products module

- [x] 2.1 Create `Product` entity (`id`, `name`, `description`, `price`, `sku`, `createdAt`) mapped to `products` table
- [x] 2.2 Create `ProductsModule`, `ProductsService` (find all), and `ProductsController` with `GET /products`
- [x] 2.3 Register `ProductsModule` in `AppModule`

## 3. Orders module

- [x] 3.1 Create `Order` entity (`id`, `productId`, `quantity`, `totalAmount`, `status`, `createdAt`) with `@ManyToOne` relation to `Product`
- [x] 3.2 Create `OrdersModule`, `OrdersService` (find all with product join), and `OrdersController` with `GET /orders`
- [x] 3.3 Register `OrdersModule` in `AppModule`

## 4. Seed data

- [x] 4.1 Create `src/seed/seed.ts` script using TypeORM `DataSource` to insert 5+ dummy products and 5+ dummy orders (idempotent — skip if data already exists)
- [x] 4.2 Add `"seed": "ts-node src/seed/seed.ts"` npm script to `package.json`

## 5. Verification

- [x] 5.1 Run `npm run seed` against local MySQL and confirm rows in `products` and `orders` tables
- [x] 5.2 Start the app with `npm run start:dev` and verify `GET /products` returns 200 with product array
- [x] 5.3 Verify `GET /orders` returns 200 with order array including product references
