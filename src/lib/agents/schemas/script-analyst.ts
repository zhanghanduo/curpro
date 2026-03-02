import { z } from 'zod'

export const scriptAnalystInputSchema = z.object({
  scriptContent: z.string().min(1),
})

const beatSchema = z.object({
  beatNumber: z.number(),
  description: z.string(),
  dialogue: z.string().nullable(),
})

const sceneSchema = z.object({
  sceneNumber: z.number(),
  title: z.string(),
  summary: z.string(),
  location: z.string(),
  timeOfDay: z.enum(['day', 'night', 'dawn', 'dusk', 'unspecified']),
  characterNames: z.array(z.string()),
  emotionStart: z.string(),
  emotionEnd: z.string(),
  pace: z.enum(['fast', 'medium', 'slow']),
  isClimax: z.boolean(),
  isTurningPoint: z.boolean(),
  beats: z.array(beatSchema),
})

export const scriptAnalystOutputSchema = z.object({
  storyType: z.string(),
  totalScenes: z.number(),
  emotionArc: z.string(),
  scenes: z.array(sceneSchema),
})

export type ScriptAnalystInput = z.infer<typeof scriptAnalystInputSchema>
export type ScriptAnalystOutput = z.infer<typeof scriptAnalystOutputSchema>
