// The only module that imports lucide-react (CODING_STANDARDS.md, "Libraries").
// Re-export each icon as it comes into use; the Status and toast icons the
// spec names are here ahead of their features. Lucide marks an icon aria-hidden
// unless it is given an accessible name, so icons beside text are decorative.
export type { LucideIcon as Icon } from 'lucide-react';
export {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  Eye,
  EyeOff,
  Gift,
  Info,
  LoaderCircle,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Moon,
  Plus,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
