import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('usuario_rol')
@Unique('uq_usuario_rol', ['id_usuario', 'id_rol']) // evita asignar dos veces el mismo rol
export class UsuarioRol {
  @PrimaryGeneratedColumn('uuid')
  id_usuario_rol!: string;

  // FK a usuario(id_usuario)
  @Column({ type: 'uuid' })
  id_usuario!: string;

  // FK a rol(id_rol)
  @Column({ type: 'uuid' })
  id_rol!: string;

  @CreateDateColumn({ type: 'timestamp' })
  fecha_asignacion!: Date;

  @Column({ type: 'boolean', default: true })
  estado!: boolean;
}
