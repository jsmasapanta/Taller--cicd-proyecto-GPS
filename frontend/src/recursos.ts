import type { Registro } from './api';

export type Campo = {
  nombre: string;
  etiqueta: string;
  tipo: 'text' | 'email' | 'password' | 'checkbox' | 'select';
  requerido?: boolean;
  max?: number;
  // para selects: de qué recurso salen las opciones y cómo se muestran
  opciones?: { ruta: string; id: string; texto: (r: Registro) => string };
  soloAlCrear?: boolean; // ej. password: obligatoria al crear, opcional al editar
};

export type Recurso = {
  titulo: string;
  ruta: string;
  id: string;
  campos: Campo[];
};

const estado: Campo = { nombre: 'estado', etiqueta: 'Activo', tipo: 'checkbox' };

export const recursos: Recurso[] = [
  {
    titulo: 'Personas',
    ruta: '/persona',
    id: 'id_persona',
    campos: [
      { nombre: 'nombres', etiqueta: 'Nombres', tipo: 'text', requerido: true, max: 100 },
      { nombre: 'apellidos', etiqueta: 'Apellidos', tipo: 'text', requerido: true, max: 100 },
      { nombre: 'identificacion', etiqueta: 'Identificación', tipo: 'text', requerido: true, max: 20 },
      { nombre: 'correo', etiqueta: 'Correo', tipo: 'email', requerido: true, max: 150 },
      { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'text', max: 20 },
      estado,
    ],
  },
  {
    titulo: 'Roles',
    ruta: '/rol',
    id: 'id_rol',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, max: 50 },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'text', max: 255 },
      estado,
    ],
  },
  {
    titulo: 'Usuarios',
    ruta: '/usuario',
    id: 'id_usuario',
    campos: [
      {
        nombre: 'id_persona',
        etiqueta: 'Persona',
        tipo: 'select',
        requerido: true,
        opciones: {
          ruta: '/persona',
          id: 'id_persona',
          texto: (p) => `${p.nombres} ${p.apellidos} (${p.identificacion})`,
        },
      },
      { nombre: 'username', etiqueta: 'Usuario', tipo: 'text', requerido: true, max: 50 },
      { nombre: 'password', etiqueta: 'Contraseña', tipo: 'password', requerido: true, max: 72, soloAlCrear: true },
      estado,
    ],
  },
  {
    titulo: 'Asignar roles',
    ruta: '/usuario-rol',
    id: 'id_usuario_rol',
    campos: [
      {
        nombre: 'id_usuario',
        etiqueta: 'Usuario',
        tipo: 'select',
        requerido: true,
        opciones: { ruta: '/usuario', id: 'id_usuario', texto: (u) => String(u.username) },
      },
      {
        nombre: 'id_rol',
        etiqueta: 'Rol',
        tipo: 'select',
        requerido: true,
        opciones: { ruta: '/rol', id: 'id_rol', texto: (r) => String(r.nombre) },
      },
      estado,
    ],
  },
];
