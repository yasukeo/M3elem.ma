import type { ColorToken } from '@/theme';

export type ChatTone = 'light' | 'night';

/** Colour roles for the chat in the client (light) and pro (night) themes. */
export const chatTones: Record<
  ChatTone,
  {
    bg: ColorToken;
    surface: ColorToken;
    field: ColorToken;
    theirBubble: ColorToken;
    text: ColorToken;
    muted: ColorToken;
    chip: ColorToken;
  }
> = {
  light: { bg: 'background', surface: 'card', field: 'background', theirBubble: 'card', text: 'ink', muted: 'muted', chip: 'primarySoft' },
  night: { bg: 'night', surface: 'nightCard', field: 'nightRaised', theirBubble: 'nightCard', text: 'white', muted: 'nightMuted', chip: 'nightRaised' },
};
