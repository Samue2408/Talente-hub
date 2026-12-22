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
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  StickyNote,
  Tag,
  Trash2,
  UserRound,
  ListFilter,
  RefreshCw,
  Bell,
  LifeBuoy,
  Settings,
  Pause,
  Play,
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
  'arrow-left': ArrowLeft,
  'arrow-down': ArrowDown,
  'arrow-up': ArrowUp,
  'arrow-up-down': ArrowUpDown,
  'list-filter': ListFilter,
  'refresh-cw': RefreshCw,
  'bell': Bell,
  'life-buoy': LifeBuoy,
  'settings': Settings,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'calendar-days': CalendarDays,
  'clock': Clock,
  'eye': Eye,
  'eye-off': EyeOff,
  'file-text': FileText,
  'graduation-cap': GraduationCap,
  'mail': Mail,
  'pencil': Pencil,
  'phone': Phone,
  'sticky-note': StickyNote,
  'tag': Tag,
  'trash': Trash2,
  'user-round': UserRound,
  'pause': Pause,
  'play': Play,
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
