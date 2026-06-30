import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { Order, OrderStatus } from '../orders/order.entity';
import { Product } from '../products/product.entity';

config();

const dataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  entities: [Product, Order],
  synchronize: true,
});

const dummyProducts = [
  {
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with USB receiver',
    price: 29.99,
    sku: 'WM-001',
  },
  {
    name: 'Mechanical Keyboard',
    description: 'RGB mechanical keyboard with blue switches',
    price: 89.99,
    sku: 'MK-002',
  },
  {
    name: 'USB-C Hub',
    description: '7-in-1 USB-C hub with HDMI and SD card reader',
    price: 49.99,
    sku: 'UH-003',
  },
  {
    name: 'Laptop Stand',
    description: 'Adjustable aluminum laptop stand',
    price: 39.99,
    sku: 'LS-004',
  },
  {
    name: 'Webcam HD',
    description: '1080p webcam with built-in microphone',
    price: 59.99,
    sku: 'WC-005',
  },
];

async function seed() {
  await dataSource.initialize();

  const productRepository = dataSource.getRepository(Product);
  const orderRepository = dataSource.getRepository(Order);

  const existingProductCount = await productRepository.count();
  if (existingProductCount > 0) {
    console.log('Seed skipped: products already exist.');
    await dataSource.destroy();
    return;
  }

  const products = await productRepository.save(dummyProducts);

  const dummyOrders = [
    {
      productId: products[0].id,
      quantity: 2,
      totalAmount: 59.98,
      status: OrderStatus.DELIVERED,
    },
    {
      productId: products[1].id,
      quantity: 1,
      totalAmount: 89.99,
      status: OrderStatus.SHIPPED,
    },
    {
      productId: products[2].id,
      quantity: 3,
      totalAmount: 149.97,
      status: OrderStatus.PROCESSING,
    },
    {
      productId: products[3].id,
      quantity: 1,
      totalAmount: 39.99,
      status: OrderStatus.PENDING,
    },
    {
      productId: products[4].id,
      quantity: 2,
      totalAmount: 119.98,
      status: OrderStatus.CANCELLED,
    },
  ];

  await orderRepository.save(dummyOrders);

  console.log(`Seeded ${products.length} products and ${dummyOrders.length} orders.`);
  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
