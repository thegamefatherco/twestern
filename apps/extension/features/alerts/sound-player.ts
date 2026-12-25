const PLAY_SOUND = "play-alert-sound";

/** What the background sends to the offscreen page. */
export interface PlaySoundMessage {
  dataUrl: string;
  type: typeof PLAY_SOUND;
}

export const playSoundMessage = (dataUrl: string): PlaySoundMessage => ({
  dataUrl,
  type: PLAY_SOUND,
});

export const isPlaySoundMessage = (
  message: unknown
): message is PlaySoundMessage =>
  typeof message === "object" &&
  message !== null &&
  "type" in message &&
  message.type === PLAY_SOUND &&
  "dataUrl" in message &&
  typeof message.dataUrl === "string" &&
  message.dataUrl.startsWith("data:");

/** Resolves to whether the sound started. Needs a page: service workers can't play audio. */
export const playAudio = async (dataUrl: string): Promise<boolean> => {
  try {
    await new Audio(dataUrl).play();
    return true;
  } catch (error) {
    console.error("[western] Could not play a sound", error);
    return false;
  }
};

/** Plays what the background asks for. Runs in the offscreen page. */
export const listenForSounds = (): void => {
  browser.runtime.onMessage.addListener(
    (message: unknown, sender, sendResponse) => {
      // Messages from a tab may come from the game page, through entrypoints/content.ts.
      if (
        sender.id !== browser.runtime.id ||
        sender.tab !== undefined ||
        !isPlaySoundMessage(message)
      ) {
        return false;
      }
      const respond = async (): Promise<void> => {
        sendResponse(await playAudio(message.dataUrl));
      };
      void respond();
      // Keeps the channel open for the response.
      return true;
    }
  );
};
