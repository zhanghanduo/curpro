export type CompilerInputs = {
  storyboardOutput: {
    totalPanels: number
    panels: Array<{
      panelNumber: number
      sceneNumber: number
      description: string
      dialogue?: string | null
      characterNames: string[]
      location: string
      shotType: string
      mood?: string
    }>
  }
  cinematographerOutput: {
    panelCameraDesigns: Array<{
      panelNumber: number
      shotType: string
      cameraAngle: string
      cameraMovement: string
      depthOfField: string
      focalLength?: string
      specialTechnique?: string
      transitionIn?: string
      transitionOut?: string
    }>
  }
  actingDirectorOutput: {
    panelActingDirections: Array<{
      panelNumber: number
      characterActions: Array<{
        characterName: string
        action: string
        expression: string
        bodyLanguage?: string
      }>
      lipSyncMarkers?: Array<{
        characterName: string
        dialogue: string
      }>
      dynamicNotes?: string
    }>
  }
  artDirectorOutput: {
    globalStyle: {
      artStyle: string
      artStylePrompt: string
      colorTone: string
      texture: string
      qualityTokens: string[]
      negativePrompt: string
    }
    perScenePalette: Array<{
      sceneNumber: number
      dominantColor: string
      colorTemperature: string
      saturation: string
      contrast: string
    }>
  }
  scenicDesignerOutput: {
    sceneDesigns: Array<{
      sceneNumber: number
      imagePrompt: string
      lighting: {
        preset: string
        description: string
      }
      colorPalette: {
        primary: string
        mood: string
      }
      atmosphereKeywords: string[]
    }>
  }
  castingDirectorOutput: {
    characters: Array<{
      name: string
      identityAnchor: string
      visualDescription: string
    }>
  }
}

export type CompiledPanel = {
  panelNumber: number
  sceneNumber: number
  imagePrompt: string
  videoPrompt: string
  negativePrompt: string
}

export type CompiledPrompts = {
  compiledPanels: CompiledPanel[]
}
