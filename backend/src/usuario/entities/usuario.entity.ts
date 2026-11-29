import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id_usuario!: string;

  // FK a persona(id_persona); UNIQUE → relación 1 : 0..1
  @Column({ type: 'uuid', unique: true })
  id_persona!: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  username!: string;

  // select: false → nunca se devuelve en las consultas
  @Column({ type: 'varchar', length: 255, select: false })
  password_hash!: string;

  @Column({ type: 'boolean', default: true })
  estado!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  fecha_creacion!: Date;
}
