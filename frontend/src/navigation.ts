import {
  Sun,
  Inbox,
  CalendarDays,
  Repeat2,
  History,
  ChartNoAxesColumn,
  Code2,
  BookOpen,
  Dumbbell,
  Utensils,
  Users,
  Leaf,
  Coffee,
} from 'lucide-react'

export const nav = {
  Today: Sun,
  Inbox,
  Planner: CalendarDays,
  Routines: Repeat2,
  History,
  Reports: ChartNoAxesColumn,
}
export const icons = {
  DSA: Code2,
  Study: BookOpen,
  Gym: Dumbbell,
  Food: Utensils,
  Social: Users,
  Personal: Leaf,
  Rest: Coffee,
}
export type Page = string
export const areaClass = (name: string) => (Object.hasOwn(icons, name) ? name : 'Personal')
export const areaIcon = (name: string) => icons[areaClass(name) as keyof typeof icons]
