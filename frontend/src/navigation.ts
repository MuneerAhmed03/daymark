import { PAGE } from '../../shared/constants'
import type { AreaConfig } from '../../shared/preferences'
import {
  Circle,
  Book,
  Leaf,
  Music,
  Camera,
  Star,
  Heart,
  Coffee,
  Globe,
  Palette,
  Briefcase,
  Bike,
  Home,
  Sparkles,
  Sun,
  Mountain,
  Code,
  Pencil,
  Flower,
  Dumbbell,
  Compass,
  Inbox,
  CalendarDays,
  Repeat2,
  History,
  ChartNoAxesColumn,
} from 'lucide-react'

export const nav = {
  [PAGE.today]: Sun,
  [PAGE.inbox]: Inbox,
  [PAGE.planner]: CalendarDays,
  [PAGE.routines]: Repeat2,
  [PAGE.history]: History,
  [PAGE.reports]: ChartNoAxesColumn,
}
export type Page = string
export const icons = {
  Book,
  Leaf,
  Music,
  Camera,
  Star,
  Heart,
  Coffee,
  Globe,
  Palette,
  Briefcase,
  Bike,
  Home,
  Sparkles,
  Sun,
  Mountain,
  Code,
  Pencil,
  Flower,
  Dumbbell,
  Compass,
}
export function appearance(area?: AreaConfig) {
  const color = area?.color ?? '#606861'
  return {
    Icon: area ? icons[area.icon] : Circle,
    style: { color, backgroundColor: `color-mix(in srgb, ${color} 11%, white)` },
  }
}
