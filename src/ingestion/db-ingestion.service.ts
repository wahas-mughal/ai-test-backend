import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../orders/order.entity';
import { Product } from '../products/product.entity';
import { IngestionSource } from './ingestion.types';

@Injectable()
export class DbIngestionService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
  ) {}

  async loadProducts(): Promise<IngestionSource[]> {
    const products = await this.productsRepository.find({ order: { id: 'ASC' } });

    return products.map((product) => ({
      sourceKey: `product:${product.id}`,
      sourceType: 'product',
      title: `Product #${product.id} — ${product.name}`,
      content: this.serializeProduct(product),
    }));
  }

  async loadOrders(): Promise<IngestionSource[]> {
    const orders = await this.ordersRepository.find({
      relations: { product: true },
      order: { id: 'ASC' },
    });

    return orders.map((order) => ({
      sourceKey: `order:${order.id}`,
      sourceType: 'order',
      title: `Order #${order.id}`,
      content: this.serializeOrder(order),
    }));
  }

  serializeProduct(product: Product): string {
    return [
      `Product #${product.id} — ${product.name} (SKU: ${product.sku})`,
      `Price: $${Number(product.price).toFixed(2)}`,
      `Description: ${product.description ?? 'No description provided.'}`,
    ].join('\n');
  }

  serializeOrder(order: Order): string {
    const productName = order.product?.name ?? 'Unknown product';
    const productSku = order.product?.sku ?? 'N/A';
    const createdAt = order.createdAt.toISOString().slice(0, 10);

    return [
      `Order #${order.id} — Status: ${order.status}`,
      `Product: ${productName} (SKU: ${productSku})`,
      `Quantity: ${order.quantity} | Total: $${Number(order.totalAmount).toFixed(2)} | Created: ${createdAt}`,
    ].join('\n');
  }
}
