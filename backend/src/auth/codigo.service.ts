import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

@Injectable()
export class CodigoService {
  private readonly pepper: string;

  constructor(config: ConfigService) {
    this.pepper = config.getOrThrow<string>('OTP_PEPPER');
  }

  // Código aleatorio de seis dígitos (incluye ceros a la izquierda).
  generar(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  // Resumen HMAC-SHA-256: en la BD nunca se guarda el código en texto plano.
  resumen(codigo: string): string {
    return createHmac('sha256', this.pepper).update(codigo).digest('hex');
  }

  // Comparación en tiempo constante para no filtrar información por tiempos de respuesta.
  coincide(codigo: string, resumen: string): boolean {
    if (!/^\d{6}$/.test(codigo) || !/^[a-f0-9]{64}$/.test(resumen)) return false;
    return timingSafeEqual(Buffer.from(this.resumen(codigo), 'hex'), Buffer.from(resumen, 'hex'));
  }
}
