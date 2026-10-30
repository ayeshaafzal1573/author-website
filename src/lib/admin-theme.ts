import { designSchema, COLOR_PRESETS } from "@/lib/settings-schema";
import { themeStyle } from "@/lib/theme";

/** The admin always uses the default palette so customisation can never make it unusable. */
export const adminThemeStyle = themeStyle(designSchema.parse({ colors: { ...COLOR_PRESETS.cream.colors } }));
