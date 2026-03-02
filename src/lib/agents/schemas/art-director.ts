import { z } from 'zod'

export const artDirectorInputSchema = z.object({
  storyType: z.string(),
  scriptAnalysis: z.record(z.unknown()),
  sceneDesigns: z.record(z.unknown()),
})

const globalStyleSchema = z.object({
  artStyle: z.string(),
  artStylePrompt: z.string(),
  colorTone: z.string(),
  texture: z.string(),
  qualityTokens: z.array(z.string()),
  negativePrompt: z.string(),
})

const scenePaletteSchema = z.object({
  sceneNumber: z.number(),
  dominantColor: z.string(),
  colorTemperature: z.enum(['warm', 'neutral', 'cool']),
  saturation: z.enum(['high', 'medium', 'low']),
  contrast: z.enum(['high', 'medium', 'low']),
  colorNotes: z.string(),
  styleOverride: z.string().nullable(),
})

export const artDirectorOutputSchema = z.object({
  globalStyle: globalStyleSchema,
  perScenePalette: z.array(scenePaletteSchema),
})

export type ArtDirectorInput = z.infer<typeof artDirectorInputSchema>
export type ArtDirectorOutput = z.infer<typeof artDirectorOutputSchema>
