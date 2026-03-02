import { z } from 'zod'

export const clipMasterInputSchema = z.object({
  scriptAnalysis: z.record(z.unknown()),
  charactersInfo: z.string().optional(),
  locationsInfo: z.string().optional(),
})

const clipSchema = z.object({
  clipNumber: z.number(),
  title: z.string(),
  content: z.string(),
  startScene: z.number(),
  endScene: z.number(),
  characterNames: z.array(z.string()),
  location: z.string(),
})

export const clipMasterOutputSchema = z.object({
  clips: z.array(clipSchema),
})

export type ClipMasterInput = z.infer<typeof clipMasterInputSchema>
export type ClipMasterOutput = z.infer<typeof clipMasterOutputSchema>
