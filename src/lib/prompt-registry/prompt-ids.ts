export const PROMPT_IDS = {
  // --- Ported from waoowaoo (27 prompts) ---
  CHARACTER_IMAGE_TO_DESCRIPTION: 'character_image_to_description',
  CHARACTER_REFERENCE_TO_SHEET: 'character_reference_to_sheet',
  AGENT_ACTING_DIRECTION: 'agent_acting_direction',
  AGENT_CHARACTER_PROFILE: 'agent_character_profile',
  AGENT_CHARACTER_VISUAL: 'agent_character_visual',
  AGENT_CINEMATOGRAPHER: 'agent_cinematographer',
  AGENT_CLIP: 'agent_clip',
  AGENT_SHOT_VARIANT_ANALYSIS: 'agent_shot_variant_analysis',
  AGENT_SHOT_VARIANT_GENERATE: 'agent_shot_variant_generate',
  AGENT_STORYBOARD_DETAIL: 'agent_storyboard_detail',
  AGENT_STORYBOARD_INSERT: 'agent_storyboard_insert',
  AGENT_STORYBOARD_PLAN: 'agent_storyboard_plan',
  CHARACTER_CREATE: 'character_create',
  CHARACTER_DESCRIPTION_UPDATE: 'character_description_update',
  CHARACTER_MODIFY: 'character_modify',
  CHARACTER_REGENERATE: 'character_regenerate',
  EPISODE_SPLIT: 'episode_split',
  IMAGE_PROMPT_MODIFY: 'image_prompt_modify',
  LOCATION_CREATE: 'location_create',
  LOCATION_DESCRIPTION_UPDATE: 'location_description_update',
  LOCATION_MODIFY: 'location_modify',
  LOCATION_REGENERATE: 'location_regenerate',
  SCREENPLAY_CONVERSION: 'screenplay_conversion',
  SELECT_LOCATION: 'select_location',
  SINGLE_PANEL_IMAGE: 'single_panel_image',
  STORYBOARD_EDIT: 'storyboard_edit',
  VOICE_ANALYSIS: 'voice_analysis',

  // --- New prompts for CutPro pipeline ---
  SCRIPT_ANALYST: 'script_analyst',
  SCENIC_DESIGNER: 'scenic_designer',
  ART_DIRECTOR: 'art_director',
} as const

export type PromptId = (typeof PROMPT_IDS)[keyof typeof PROMPT_IDS]
