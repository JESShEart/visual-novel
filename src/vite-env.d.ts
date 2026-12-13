/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** The version in package.json, filled in by vite.config.ts. Read it as GAME_VERSION, from user-interface/version.ts. */
declare const __APP_VERSION__: string;

/** An ink story, compiled at build time by build/inkPlugin.ts. */
declare module '*.ink' {
  /** The compiled story's JSON, for `new Story(...)` or StoryRunner. */
  const compiled: string;
  export default compiled;
  /** A short hash of the compiled story, kept in saves. */
  export const storyHash: string;
}

/** Dev-only shortcuts, read by user-interface/devSettings.ts. */
interface ImportMetaEnv {
  readonly VITE_DEV_START_AT?: string;
}
