import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type DocumentSourceType = 'file' | 'product' | 'order';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'source_key', unique: true })
  sourceKey: string;

  @Column({ name: 'source_type', type: 'varchar', length: 20 })
  sourceType: DocumentSourceType;

  @Column({ name: 'content_hash' })
  contentHash: string;

  @Column({ name: 'last_indexed_at', type: 'datetime' })
  lastIndexedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
