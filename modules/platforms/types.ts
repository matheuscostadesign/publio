export type TargetPlatformId =
  | "LINKEDIN"
  | "INSTAGRAM"
  | "YOUTUBE"
  | "TIKTOK"
  | "PINTEREST"
  | "BLOG"
  | "GITHUB";

export type PlatformDefinition = {
  id: TargetPlatformId;
  name: string;
  formatLabel: string;
  description: string;
  mvpAvailable: boolean;
  plannedPhase: 2 | 4;
};
