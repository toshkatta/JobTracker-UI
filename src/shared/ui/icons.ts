// The only module that imports lucide-react (CODING_STANDARDS.md, "Libraries").
// Re-export each icon as it comes into use. Lucide marks an icon aria-hidden
// unless it is given an accessible name, so icons beside text are decorative.
export type { LucideIcon as Icon } from 'lucide-react';
export {
  ChevronDown,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
