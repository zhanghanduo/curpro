import { z } from 'zod'

export const cinematographerInputSchema = z.object({
  panels: z.array(z.record(z.unknown())),
  locationsDescription: z.string().optional(),
  charactersInfo: z.string().optional(),
})

const panelCameraSchema = z.object({
  panelNumber: z.number(),
  shotType: z.string(),
  cameraAngle: z.string(),
  cameraMovement: z.string(),
  depthOfField: z.string(),
  focalLength: z.string().optional(),
  specialTechnique: z.string().optional(),
  transitionIn: z.string().optional(),
  transitionOut: z.string().optional(),
})

export const cinematographerOutputSchema = z.object({
  panelCameraDesigns: z.array(panelCameraSchema),
})

export type CinematographerInput = z.infer<typeof cinematographerInputSchema>
export type CinematographerOutput = z.infer<typeof cinematographerOutputSchema>
