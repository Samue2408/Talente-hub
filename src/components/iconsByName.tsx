"use client";

import { 
  HelpCircle, 
  House,  
  BookUser,
  Search,
  Link,
  User,
  Lock,
  LogOut,
  Moon,
  Sun,
  Users,
  UserRoundCheck,
  BriefcaseBusiness,
  FileClock,
  Menu,
  X,
} from 'lucide-react';
import { LucideProps } from 'lucide-react';

const iconMap = {
  'house': House,
  'book-user': BookUser,
  'search': Search,
  'link': Link,
  'user': User,
  'lock': Lock,
  'log-out': LogOut,
  'moon': Moon,
  'sun': Sun,
  'users': Users,
  'user-round-check': UserRoundCheck,
  'briefcase-business': BriefcaseBusiness,
  'file-clock': FileClock,
  'menu': Menu,
  'close': X,
};

interface IconoDinamicoProps extends Omit<LucideProps, 'ref'> {
  name: string;
}

export default function IconsByName({ name, ...props }: IconoDinamicoProps) {
  // 2. Buscar en el mapa optimizado
  const LucideIcon = iconMap[name as keyof typeof iconMap];

  if (!LucideIcon) {
    // Retorna el icono por defecto de inmediato sin usar 'dynamic'
    return <HelpCircle {...props} />;
  }

  return <LucideIcon {...props} />;
}
