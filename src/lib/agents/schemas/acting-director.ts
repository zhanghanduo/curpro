import { z } from 'zod'

export const actingDirectorInputSchema = z.object({
  panels: z.array(z.record(z.unknown())),
  charactersInfo: z.string().optional(),
})

const panelActingSchema = z.object({
  panelNumber: z.number(),
  characterActions: z.array(
    z.object({
      characterName: z.string(),
      action: z.string(),
      expression: z.string(),
      bodyLanguage: z.string().optional(),
    }),
  ),
  lipSyncMarkers: z.array(
    z.object({
      characterName: z.string(),
      dialogue: z.string(),
      startBeat: z.number().optional(),
      endBeat: z.number().optional(),
    }),
  ).optional(),
  dynamicNotes: z.string().optional(),
})

export const actingDirectorOutputSchema = z.object({
  panelActingDirections: z.array(panelActingSchema),
})

export type ActingDirectorInput = z.infer<typeof actingDirectorInputSchema>
export type ActingDirectorOutput = z.infer<typeof actingDirectorOutputSchema>
