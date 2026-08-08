"use client";

import dynamic from 'next/dynamic';
import dynamicIconImports from 'lucide-react/dynamicIconImports';
import { LucideProps } from 'lucide-react';

// 1. Definimos los tipos para que TypeScript valide que el texto es un icono real
interface IconoDinamicoProps extends Omit<LucideProps, 'ref'> {
  name: string; // El texto que viene de tu API/Base de datos
}

export default function IconsByName({ name, ...props }: IconoDinamicoProps) {
  // 2. Validamos si el string coincide con un icono existente en Lucide
  const isValidIcon = name in dynamicIconImports;

  if (!isValidIcon) {
    // Retorna un icono por defecto o null si el texto no es válido
    const FallbackIcon = dynamic(dynamicIconImports['help-circle']);
    return <FallbackIcon {...props} />;
  }

  // 3. Cargamos dinámicamente el icono solicitado en tiempo de ejecución
  const LucideIcon = dynamic(dynamicIconImports[name as keyof typeof dynamicIconImports]);

  return <LucideIcon {...props} />;
}