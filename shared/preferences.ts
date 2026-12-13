import { PAGE, DEFAULT_LABEL, reasonKinds } from './constants.ts'
import { z } from 'zod'

export const iconNames = [
  'Book',
  'Leaf',
  'Music',
  'Camera',
  'Star',
  'Heart',
  'Coffee',
  'Globe',
  'Palette',
  'Briefcase',
  'Bike',
  'Home',
  'Sparkles',
  'Sun',
  'Mountain',
  'Code',
  'Pencil',
  'Flower',
  'Dumbbell',
  'Compass',
] as const
export const colors = [
  '#396fbc',
  '#805cc2',
  '#bd5728',
  '#307653',
  '#af4368',
  '#167a7a',
  '#90682e',
  '#5957bb',
  '#926182',
  '#466674',
]
const reservedNames = new Set<string>([...Object.values(PAGE), DEFAULT_LABEL.area])
export const areaName = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .refine(
    (name) => !reservedNames.has(name) && !Object.hasOwn(Object.prototype, name),
    'Choose a different area name',
  )
export const areaOptions = z.strictObject({
  name: areaName,
  icon: z.enum(iconNames),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  description: z.string().trim().max(500),
  evidenceHint: z.string().trim().max(200),
  includeInProgress: z.boolean(),
  includeInReports: z.boolean(),
  shareNameWithAI: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
  archived: z.boolean(),
})
export type AreaConfig = z.infer<typeof areaOptions> & { id: string }
export const questionText = z.string().trim().min(1).max(240)
export const question = z.strictObject({ text: questionText, areaId: z.string().nullable() })
export const reasonText = z.string().trim().min(1).max(100)
export const catalog = z.enum(reasonKinds)
export const reason = z.strictObject({
  kind: catalog,
  text: reasonText,
  archived: z.boolean().default(false),
})
export const preferences = z.strictObject({
  weekStart: z.number().int().min(0).max(6).nullable(),
  defaultAreaId: z.string().nullable(),
  aiInstructions: z.string().trim().max(1000),
})
export type Settings = z.infer<typeof preferences>
export type Question = z.infer<typeof question> & { id: number }
export type Reason = z.infer<typeof reason> & { id: number }
export const defaultQuestions = [
  'What did you accomplish?',
  'What changed as a result of doing this?',
  'What did you learn?',
  'What was harder than expected?',
  'What would you do differently next time?',
  'What helped you get this done?',
  'What is clearer now than before?',
]
