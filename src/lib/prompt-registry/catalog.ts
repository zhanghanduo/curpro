import { PROMPT_IDS, type PromptId } from './prompt-ids'
import type { PromptCatalogEntry } from './types'

export const PROMPT_CATALOG: Record<PromptId, PromptCatalogEntry> = {
  // --- Character Reference ---
  [PROMPT_IDS.CHARACTER_IMAGE_TO_DESCRIPTION]: {
    pathStem: 'character-reference/character_image_to_description',
    variableKeys: [],
  },
  [PROMPT_IDS.CHARACTER_REFERENCE_TO_SHEET]: {
    pathStem: 'character-reference/character_reference_to_sheet',
    variableKeys: [],
  },

  // --- Casting Director ---
  [PROMPT_IDS.AGENT_CHARACTER_PROFILE]: {
    pathStem: 'casting-director/agent_character_profile',
    variableKeys: ['input', 'characters_lib_info'],
  },
  [PROMPT_IDS.AGENT_CHARACTER_VISUAL]: {
    pathStem: 'casting-director/agent_character_visual',
    variableKeys: ['character_profiles'],
  },

  // --- Clip Master ---
  [PROMPT_IDS.AGENT_CLIP]: {
    pathStem: 'clip-master/agent_clip',
    variableKeys: ['input', 'locations_lib_name', 'characters_lib_name', 'characters_introduction'],
  },

  // --- Storyboard ---
  [PROMPT_IDS.AGENT_STORYBOARD_PLAN]: {
    pathStem: 'storyboard/agent_storyboard_plan',
    variableKeys: [
      'characters_lib_name',
      'locations_lib_name',
      'characters_introduction',
      'characters_appearance_list',
      'characters_full_description',
      'clip_json',
      'clip_content',
    ],
  },
  [PROMPT_IDS.AGENT_STORYBOARD_DETAIL]: {
    pathStem: 'storyboard/agent_storyboard_detail',
    variableKeys: ['panels_json', 'characters_age_gender', 'locations_description'],
  },
  [PROMPT_IDS.AGENT_STORYBOARD_INSERT]: {
    pathStem: 'storyboard/agent_storyboard_insert',
    variableKeys: [
      'prev_panel_json',
      'next_panel_json',
      'characters_full_description',
      'locations_description',
      'user_input',
    ],
  },

  // --- Cinematographer ---
  [PROMPT_IDS.AGENT_CINEMATOGRAPHER]: {
    pathStem: 'cinematographer/agent_cinematographer',
    variableKeys: ['panels_json', 'panel_count', 'locations_description', 'characters_info'],
  },

  // --- Acting Director ---
  [PROMPT_IDS.AGENT_ACTING_DIRECTION]: {
    pathStem: 'acting-director/agent_acting_direction',
    variableKeys: ['panels_json', 'panel_count', 'characters_info'],
  },

  // --- Screenplay ---
  [PROMPT_IDS.SCREENPLAY_CONVERSION]: {
    pathStem: 'screenplay/screenplay_conversion',
    variableKeys: ['clip_content', 'locations_lib_name', 'characters_lib_name', 'characters_introduction', 'clip_id'],
  },

  // --- Shot Variant ---
  [PROMPT_IDS.AGENT_SHOT_VARIANT_ANALYSIS]: {
    pathStem: 'shot-variant/agent_shot_variant_analysis',
    variableKeys: ['panel_description', 'shot_type', 'camera_move', 'location', 'characters_info'],
  },
  [PROMPT_IDS.AGENT_SHOT_VARIANT_GENERATE]: {
    pathStem: 'shot-variant/agent_shot_variant_generate',
    variableKeys: [
      'original_description',
      'original_shot_type',
      'original_camera_move',
      'location',
      'characters_info',
      'variant_title',
      'variant_description',
      'target_shot_type',
      'target_camera_move',
      'video_prompt',
      'character_assets',
      'location_asset',
      'aspect_ratio',
      'style',
    ],
  },

  // --- Character Management ---
  [PROMPT_IDS.CHARACTER_CREATE]: {
    pathStem: 'character-mgmt/character_create',
    variableKeys: ['user_input'],
  },
  [PROMPT_IDS.CHARACTER_DESCRIPTION_UPDATE]: {
    pathStem: 'character-mgmt/character_description_update',
    variableKeys: ['original_description', 'modify_instruction', 'image_context'],
  },
  [PROMPT_IDS.CHARACTER_MODIFY]: {
    pathStem: 'character-mgmt/character_modify',
    variableKeys: ['character_input', 'user_input'],
  },
  [PROMPT_IDS.CHARACTER_REGENERATE]: {
    pathStem: 'character-mgmt/character_regenerate',
    variableKeys: ['character_name', 'current_descriptions', 'change_reason', 'novel_text'],
  },

  // --- Location Management ---
  [PROMPT_IDS.LOCATION_CREATE]: {
    pathStem: 'location-mgmt/location_create',
    variableKeys: ['user_input'],
  },
  [PROMPT_IDS.LOCATION_DESCRIPTION_UPDATE]: {
    pathStem: 'location-mgmt/location_description_update',
    variableKeys: ['location_name', 'original_description', 'modify_instruction', 'image_context'],
  },
  [PROMPT_IDS.LOCATION_MODIFY]: {
    pathStem: 'location-mgmt/location_modify',
    variableKeys: ['location_name', 'location_input', 'user_input'],
  },
  [PROMPT_IDS.LOCATION_REGENERATE]: {
    pathStem: 'location-mgmt/location_regenerate',
    variableKeys: ['location_name', 'current_descriptions'],
  },

  // --- Utility ---
  [PROMPT_IDS.EPISODE_SPLIT]: {
    pathStem: 'utility/episode_split',
    variableKeys: ['CONTENT'],
  },
  [PROMPT_IDS.IMAGE_PROMPT_MODIFY]: {
    pathStem: 'utility/image_prompt_modify',
    variableKeys: ['prompt_input', 'user_input', 'video_prompt_input'],
  },
  [PROMPT_IDS.SELECT_LOCATION]: {
    pathStem: 'utility/select_location',
    variableKeys: ['input', 'locations_lib_name'],
  },
  [PROMPT_IDS.SINGLE_PANEL_IMAGE]: {
    pathStem: 'utility/single_panel_image',
    variableKeys: ['storyboard_text_json_input', 'source_text', 'aspect_ratio', 'style'],
  },
  [PROMPT_IDS.STORYBOARD_EDIT]: {
    pathStem: 'utility/storyboard_edit',
    variableKeys: ['user_input'],
  },
  [PROMPT_IDS.VOICE_ANALYSIS]: {
    pathStem: 'utility/voice_analysis',
    variableKeys: ['input', 'characters_lib_name', 'characters_introduction', 'storyboard_json'],
  },

  // --- New CutPro Pipeline Agents ---
  [PROMPT_IDS.SCRIPT_ANALYST]: {
    pathStem: 'script-analyst/script_analyst',
    variableKeys: ['script_content'],
  },
  [PROMPT_IDS.SCENIC_DESIGNER]: {
    pathStem: 'scenic-designer/scenic_designer',
    variableKeys: ['script_analysis', 'characters_info'],
  },
  [PROMPT_IDS.ART_DIRECTOR]: {
    pathStem: 'art-director/art_director',
    variableKeys: ['story_type', 'script_analysis', 'scene_designs'],
  },
}
