import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hashPassword } from '../common/password.js';
import { CreateUsuarioDto } from './dto/create-usuario.dto.js';
import { UpdateUsuarioDto } from './dto/update-usuario.dto.js';
import { Usuario } from './entities/usuario.entity.js';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
  ) {}

  async create({ password, ...datos }: CreateUsuarioDto) {
    const usuario = this.usuarioRepository.create({
      ...datos,
      password_hash: await hashPassword(password),
    });
    const guardado = await this.usuarioRepository.save(usuario);
    // se vuelve a consultar para no devolver password_hash
    return this.findOne(guardado.id_usuario);
  }

  findAll() {
    return this.usuarioRepository.find();
  }

  async findOne(id: string) {
    const usuario = await this.usuarioRepository.findOneBy({ id_usuario: id });
    if (!usuario) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }
    return usuario;
  }

  async update(id: string, { password, ...datos }: UpdateUsuarioDto) {
    const usuario = await this.findOne(id);
    this.usuarioRepository.merge(usuario, datos);
    if (password) {
      usuario.password_hash = await hashPassword(password);
    }
    await this.usuarioRepository.save(usuario);
    return this.findOne(id);
  }

  async remove(id: string) {
    const usuario = await this.findOne(id);
    await this.usuarioRepository.remove(usuario);
    return { mensaje: `Usuario con id ${id} eliminado` };
  }
}
