import {
  Activity,
  BookOpen,
  Briefcase,
  Camera,
  Code2,
  Compass,
  Dumbbell,
  FileText,
  Globe,
  GraduationCap,
  Heart,
  Layers,
  Music,
  Palette,
  PenTool,
  Sparkles,
  Star,
  Target,
  type LucideIcon,
} from 'lucide-react';
import type { BuiltInSectionId } from '../../../types/models';

export const CUSTOM_ICON_MAP: Record<string, LucideIcon> = {
  camera: Camera,
  code: Code2,
  music: Music,
  palette: Palette,
  compass: Compass,
  sparkles: Sparkles,
  star: Star,
  heart: Heart,
  book: BookOpen,
  pen: PenTool,
  dumbbell: Dumbbell,
  globe: Globe,
  layers: Layers,
  target: Target,
};

export const BUILT_IN_ICON_MAP: Record<BuiltInSectionId, LucideIcon> = {
  reading: BookOpen,
  academics: GraduationCap,
  work: Briefcase,
  fitness: Activity,
  learning: Compass,
};

export function resolveSectionIcon(iconKey: string): LucideIcon {
  if (iconKey in BUILT_IN_ICON_MAP) {
    return BUILT_IN_ICON_MAP[iconKey as BuiltInSectionId];
  }
  return CUSTOM_ICON_MAP[iconKey] ?? FileText;
}
