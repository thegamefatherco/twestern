import { SETTINGS_SECTIONS } from "./sections.ts";

export const SettingsTool = () => (
  <div className="flex flex-col gap-4 p-3">
    {SETTINGS_SECTIONS.map(({ component: Section, id }) => (
      <Section key={id} />
    ))}
  </div>
);
