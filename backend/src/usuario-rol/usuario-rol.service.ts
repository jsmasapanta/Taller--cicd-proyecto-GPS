import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto.js';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto.js';
import { UsuarioRol } from './entities/usuario-rol.entity.js';

@Injectable()
export class UsuarioRolService {
  constructor(
    @InjectRepository(UsuarioRol)
    private readonly usuarioRolRepository: Repository<UsuarioRol>,
  ) {}

  create(createUsuarioRolDto: CreateUsuarioRolDto) {
    const usuarioRol = this.usuarioRolRepository.create(createUsuarioRolDto);
    return this.usuarioRolRepository.save(usuarioRol);
  }

  findAll() {
    return this.usuarioRolRepository.find();
  }

  async findOne(id: string) {
    const usuarioRol = await this.usuarioRolRepository.findOneBy({
      id_usuario_rol: id,
    });
    if (!usuarioRol) {
      throw new NotFoundException(`Asignación usuario_rol con id ${id} no encontrada`);
    }
    return usuarioRol;
  }

  async update(id: string, updateUsuarioRolDto: UpdateUsuarioRolDto) {
    const usuarioRol = await this.findOne(id);
    this.usuarioRolRepository.merge(usuarioRol, updateUsuarioRolDto);
    return this.usuarioRolRepository.save(usuarioRol);
  }

  async remove(id: string) {
    const usuarioRol = await this.findOne(id);
    await this.usuarioRolRepository.remove(usuarioRol);
    return { mensaje: `Asignación usuario_rol con id ${id} eliminada` };
  }
}
