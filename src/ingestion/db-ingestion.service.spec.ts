import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Order, OrderStatus } from '../orders/order.entity';
import { Product } from '../products/product.entity';
import { DbIngestionService } from './db-ingestion.service';

describe('DbIngestionService', () => {
  let service: DbIngestionService;

  const productsRepository = {
    find: jest.fn(),
  };

  const ordersRepository = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DbIngestionService,
        { provide: getRepositoryToken(Product), useValue: productsRepository },
        { provide: getRepositoryToken(Order), useValue: ordersRepository },
      ],
    }).compile();

    service = module.get(DbIngestionService);
  });

  it('serializes products into indexable text', async () => {
    productsRepository.find.mockResolvedValue([
      {
        id: 1,
        name: 'Wireless Mouse',
        sku: 'WM-001',
        price: 29.99,
        description: 'Ergonomic mouse',
      },
    ]);

    const sources = await service.loadProducts();

    expect(sources[0].sourceKey).toBe('product:1');
    expect(sources[0].content).toContain('Wireless Mouse');
    expect(sources[0].content).toContain('WM-001');
    expect(sources[0].content).toContain('$29.99');
  });

  it('serializes orders with product context', async () => {
    ordersRepository.find.mockResolvedValue([
      {
        id: 12,
        productId: 1,
        quantity: 2,
        totalAmount: 59.98,
        status: OrderStatus.SHIPPED,
        createdAt: new Date('2026-03-01T00:00:00.000Z'),
        product: {
          name: 'Wireless Mouse',
          sku: 'WM-001',
        },
      },
    ]);

    const sources = await service.loadOrders();

    expect(sources[0].sourceKey).toBe('order:12');
    expect(sources[0].content).toContain('Order #12');
    expect(sources[0].content).toContain('shipped');
    expect(sources[0].content).toContain('Wireless Mouse');
  });
});
