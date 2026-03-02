import { z } from 'zod'

export const scenicDesignerInputSchema = z.object({
  scriptAnalysis: z.record(z.unknown()),
  charactersInfo: z.string().optional(),
})

const lightingSchema = z.object({
  preset: z.string(),
  description: z.string(),
  intensity: z.enum(['soft', 'medium', 'strong']),
  direction: z.string(),
})

const colorPaletteSchema = z.object({
  primary: z.string(),
  secondary: z.string(),
  accent: z.string(),
  mood: z.string(),
})

const sceneDesignSchema = z.object({
  sceneNumber: z.number(),
  location: z.string(),
  environmentDescription: z.string(),
  lighting: lightingSchema,
  colorPalette: colorPaletteSchema,
  keyProps: z.array(z.string()),
  atmosphereKeywords: z.array(z.string()),
  imagePrompt: z.string(),
})

export const scenicDesignerOutputSchema = z.object({
  sceneDesigns: z.array(sceneDesignSchema),
})

export type ScenicDesignerInput = z.infer<typeof scenicDesignerInputSchema>
export type ScenicDesignerOutput = z.infer<typeof scenicDesignerOutputSchema>
