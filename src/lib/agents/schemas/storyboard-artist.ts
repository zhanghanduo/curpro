import { z } from 'zod'

export const storyboardArtistInputSchema = z.object({
  castingOutput: z.record(z.unknown()),
  scenicOutput: z.record(z.unknown()),
  clipOutput: z.record(z.unknown()),
})

const panelSchema = z.object({
  panelNumber: z.number(),
  sceneNumber: z.number(),
  clipNumber: z.number().optional(),
  description: z.string(),
  dialogue: z.string().nullable(),
  characterNames: z.array(z.string()),
  location: z.string(),
  shotType: z.string(),
  cameraAngle: z.string().optional(),
  mood: z.string().optional(),
})

export const storyboardArtistOutputSchema = z.object({
  totalPanels: z.number(),
  panels: z.array(panelSchema),
})

export type StoryboardArtistInput = z.infer<typeof storyboardArtistInputSchema>
export type StoryboardArtistOutput = z.infer<typeof storyboardArtistOutputSchema>
