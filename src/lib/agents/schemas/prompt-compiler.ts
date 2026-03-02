import { z } from 'zod'

export const promptCompilerInputSchema = z.object({
  storyboardOutput: z.record(z.unknown()),
  cinematographerOutput: z.record(z.unknown()),
  actingDirectorOutput: z.record(z.unknown()),
  artDirectorOutput: z.record(z.unknown()),
  scenicDesignerOutput: z.record(z.unknown()),
  castingDirectorOutput: z.record(z.unknown()),
})

const compiledPanelSchema = z.object({
  panelNumber: z.number(),
  sceneNumber: z.number(),
  imagePrompt: z.string(),
  videoPrompt: z.string(),
  negativePrompt: z.string(),
})

export const promptCompilerOutputSchema = z.object({
  compiledPanels: z.array(compiledPanelSchema),
})

export type PromptCompilerInput = z.infer<typeof promptCompilerInputSchema>
export type PromptCompilerOutput = z.infer<typeof promptCompilerOutputSchema>
