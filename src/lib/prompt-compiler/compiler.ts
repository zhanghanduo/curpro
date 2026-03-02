import type { CompiledPrompts } from './types'

/**
 * Deterministic Prompt Compiler with 4-layer fusion.
 *
 * Layer 1 (Scene Base): art style + scene description + lighting + color tone
 * Layer 2 (Character):  replace names with identity anchor descriptions
 * Layer 3 (Camera):     shot type + angle + movement + depth of field
 * Layer 4 (Dynamic):    actions + dialogue lip sync markers + transitions (video only)
 */
export function compilePrompts(dependencyOutputs: Record<string, unknown>): CompiledPrompts {
  const storyboard = dependencyOutputs.storyboard_artist as {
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

  const cinematographer = dependencyOutputs.cinematographer as {
    panelCameraDesigns: Array<{
      panelNumber: number
      shotType: string
      cameraAngle: string
      cameraMovement: string
      depthOfField: string
      focalLength?: string
      specialTechnique?: string
    }>
  }

  const actingDirector = dependencyOutputs.acting_director as {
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

  const artDirector = dependencyOutputs.art_director as {
    globalStyle: {
      artStylePrompt: string
      qualityTokens: string[]
      negativePrompt: string
    }
    perScenePalette: Array<{
      sceneNumber: number
      dominantColor: string
      colorTemperature: string
    }>
  }

  const scenicDesigner = dependencyOutputs.scenic_designer as {
    sceneDesigns: Array<{
      sceneNumber: number
      imagePrompt: string
      lighting: { preset: string; description: string }
      atmosphereKeywords: string[]
    }>
  }

  const castingDirector = dependencyOutputs.casting_director as {
    characters: Array<{
      name: string
      identityAnchor: string
    }>
  }

  // Build lookup maps
  const cameraByPanel = new Map(
    (cinematographer?.panelCameraDesigns ?? []).map((c) => [c.panelNumber, c]),
  )
  const actingByPanel = new Map(
    (actingDirector?.panelActingDirections ?? []).map((a) => [a.panelNumber, a]),
  )
  const sceneDesignByNumber = new Map(
    (scenicDesigner?.sceneDesigns ?? []).map((s) => [s.sceneNumber, s]),
  )
  const paletteByScene = new Map(
    (artDirector?.perScenePalette ?? []).map((p) => [p.sceneNumber, p]),
  )
  const characterMap = new Map(
    (castingDirector?.characters ?? []).map((c) => [c.name, c.identityAnchor]),
  )

  const globalStyle = artDirector?.globalStyle
  const panels = storyboard?.panels ?? []

  const compiledPanels = panels.map((panel) => {
    const sceneDesign = sceneDesignByNumber.get(panel.sceneNumber)
    const palette = paletteByScene.get(panel.sceneNumber)
    const camera = cameraByPanel.get(panel.panelNumber)
    const acting = actingByPanel.get(panel.panelNumber)

    // ---- Layer 1: Scene Base ----
    const sceneBase = [
      globalStyle?.artStylePrompt,
      sceneDesign?.imagePrompt,
      sceneDesign?.lighting?.description,
      palette ? `${palette.dominantColor} ${palette.colorTemperature} tones` : undefined,
      sceneDesign?.atmosphereKeywords?.join(', '),
    ]
      .filter(Boolean)
      .join(', ')

    // ---- Layer 2: Character Layer ----
    // Replace character names with their identity anchor descriptions
    let characterLayer = panel.description
    for (const charName of panel.characterNames) {
      const anchor = characterMap.get(charName)
      if (anchor) {
        characterLayer = characterLayer.replace(
          new RegExp(escapeRegex(charName), 'g'),
          anchor,
        )
      }
    }

    // ---- Layer 3: Camera Layer ----
    const cameraLayer = camera
      ? [
          camera.shotType,
          camera.cameraAngle !== 'eye level' ? camera.cameraAngle : undefined,
          camera.cameraMovement !== 'static' ? camera.cameraMovement : undefined,
          camera.depthOfField,
          camera.focalLength,
          camera.specialTechnique,
        ]
          .filter(Boolean)
          .join(', ')
      : panel.shotType

    // ---- Layer 4: Dynamic Layer (video only) ----
    const dynamicParts: string[] = []
    if (acting) {
      for (const ca of acting.characterActions) {
        const anchor = characterMap.get(ca.characterName) ?? ca.characterName
        dynamicParts.push(`${anchor} ${ca.action}, ${ca.expression}`)
        if (ca.bodyLanguage) dynamicParts.push(ca.bodyLanguage)
      }
      if (acting.lipSyncMarkers) {
        for (const ls of acting.lipSyncMarkers) {
          dynamicParts.push(`lip sync: "${ls.dialogue}"`)
        }
      }
      if (acting.dynamicNotes) dynamicParts.push(acting.dynamicNotes)
    }
    const dynamicLayer = dynamicParts.join(', ')

    // ---- Compose final prompts ----
    const imagePrompt = [
      sceneBase,
      characterLayer,
      cameraLayer,
      globalStyle?.qualityTokens?.join(', '),
    ]
      .filter(Boolean)
      .join(', ')

    const videoPrompt = [
      sceneBase,
      characterLayer,
      cameraLayer,
      dynamicLayer,
    ]
      .filter(Boolean)
      .join(', ')

    const negativePrompt =
      globalStyle?.negativePrompt ??
      'blurry, low quality, watermark, text, logo, signature, bad anatomy, deformed, mutated'

    return {
      panelNumber: panel.panelNumber,
      sceneNumber: panel.sceneNumber,
      imagePrompt,
      videoPrompt,
      negativePrompt,
    }
  })

  return { compiledPanels }
}

function escapeRegex(raw: string) {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
