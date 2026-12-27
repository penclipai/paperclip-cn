import type { LinuxProcessStartOptions } from "@penclipai/paperclip-runner";

export type { LinuxProcessStartOptions };

type LinuxProcessStartModule = Pick<
  typeof import("@penclipai/paperclip-runner"),
  "readLinuxProcessStartedAt"
>;
const sourceUrl = new URL(
  "../../../../../packages/paperclip-runner/src/live/linux-process-start.ts",
  import.meta.url,
);
const linuxProcessStart = (await import(sourceUrl.href)) as LinuxProcessStartModule;

export const readLinuxProcessStartedAt = linuxProcessStart.readLinuxProcessStartedAt;
