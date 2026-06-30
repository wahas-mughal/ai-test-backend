import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './order.entity';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,
  ) {}

  async findAll() {
    const orders = await this.ordersRepository.find({
      relations: { product: true },
      order: { id: 'ASC' },
    });

    return orders.map((order) => ({
      id: order.id,
      productId: order.productId,
      quantity: order.quantity,
      totalAmount: order.totalAmount,
      status: order.status,
      createdAt: order.createdAt,
      productName: order.product?.name ?? null,
      productSku: order.product?.sku ?? null,
    }));
  }
}
