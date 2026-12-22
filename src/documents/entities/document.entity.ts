import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { DocumentKind } from '../document-kind.enum';

@Entity({ name: 'documents' })
@Unique('UQ_documents_kind_key', ['kind', 'key'])
export class DocumentEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 10 })
  kind!: DocumentKind;

  @Column({ type: 'varchar', length: 44 })
  key!: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  number?: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  series?: string;

  @Column({
    name: 'issue_date',
    type: 'timestamp with time zone',
    nullable: true,
  })
  issueDate?: Date;

  @Column({
    name: 'issuer_document',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  issuerDocument?: string;

  @Column({
    name: 'issuer_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  issuerName?: string;

  @Column({
    name: 'recipient_document',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  recipientDocument?: string;

  @Column({
    name: 'recipient_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  recipientName?: string;

  @Column({
    name: 'total_value',
    type: 'numeric',
    precision: 15,
    scale: 2,
    nullable: true,
  })
  totalValue?: string;

  @Column({ name: 'raw_xml', type: 'text' })
  rawXml!: string;

  @Column({ name: 'parsed_json', type: 'jsonb' })
  parsedJson!: Record<string, unknown>;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp with time zone',
  })
  createdAt!: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamp with time zone',
  })
  updatedAt!: Date;
}
