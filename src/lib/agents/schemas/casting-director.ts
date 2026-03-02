import { z } from 'zod'

export const castingDirectorInputSchema = z.object({
  scriptAnalysis: z.record(z.unknown()),
  existingCharacters: z.array(z.record(z.unknown())).optional(),
})

const characterProfileSchema = z.object({
  name: z.string(),
  nameEn: z.string().optional(),
  gender: z.string(),
  age: z.string(),
  role: z.enum(['protagonist', 'supporting', 'minor', 'extra']),
  personality: z.string(),
  visualDescription: z.string(),
  identityAnchor: z.string(),
  appearanceInScenes: z.array(z.number()),
})

export const castingDirectorOutputSchema = z.object({
  characters: z.array(characterProfileSchema),
})

export type CastingDirectorInput = z.infer<typeof castingDirectorInputSchema>
export type CastingDirectorOutput = z.infer<typeof castingDirectorOutputSchema>
