import { lazy } from "react";

export const AdminPage = lazy(() =>
  import("../pages/AdminPage").then((mod) => ({ default: mod.AdminPage }))
);
export const DrivePage = lazy(() =>
  import("../pages/DrivePage").then((mod) => ({ default: mod.DrivePage }))
);
export const MeetingsPage = lazy(() =>
  import("../pages/MeetingsPage").then((mod) => ({ default: mod.MeetingsPage }))
);
export const MotionLabPage = lazy(() =>
  import("../pages/MotionLabPage").then((mod) => ({ default: mod.MotionLabPage }))
);
export const PremiumPage = lazy(() =>
  import("../pages/PremiumPage").then((mod) => ({ default: mod.PremiumPage }))
);
export const SettingsPage = lazy(() =>
  import("../pages/SettingsPage").then((mod) => ({ default: mod.SettingsPage }))
);
export const ThreeDLabPage = lazy(() =>
  import("../pages/ThreeDLabPage").then((mod) => ({ default: mod.ThreeDLabPage }))
);
export const ShaderHeroPage = lazy(() =>
  import("../pages/ShaderHeroPage").then((mod) => ({ default: mod.ShaderHeroPage }))
);
