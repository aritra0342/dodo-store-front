import { ThemeConfig, ThemeMode } from "@/types/theme";
import { generateSessionThemeCSS, extractFontUrls } from "@/lib/session-theme-helper";
import { sanitizeCSS } from "@/lib/theme-validators";
import ThemeModeSync from "./theme-mode-sync";

interface SessionThemeWrapperProps {
  children: React.ReactNode;
  sessionThemeConfig?: ThemeConfig | null;
  themeMode?: ThemeMode | null;
}

/**
 * Parse a Google Fonts URL and return the CSS font-family string.
 * e.g. "https://fonts.googleapis.com/css2?family=Inter:wght@400;700"
 *   → "'Inter', sans-serif"
 */
function parseFontFamily(url: string): string | null {
  try {
    const familyParam = new URL(url).searchParams.get("family");
    if (!familyParam) return null;
    const name = familyParam.split(":")[0].replace(/\+/g, " ");
    const sanitized = sanitizeCSS(name);
    if (!sanitized) return null;
    return `'${sanitized}', sans-serif`;
  } catch {
    return null;
  }
}

/**
 * Generate CSS for overriding the app font variables.
 *
 * primaryUrl   → replaces --font-gabarito (display / headings)
 * secondaryUrl → replaces --font-inter     (body text)
 *
 * Both also write to generic --font-primary / --font-secondary vars.
 */
function generateFontVarsCSS(
  primaryUrl: string | null,
  secondaryUrl: string | null,
): string {
  const vars: string[] = [];

  if (primaryUrl) {
    const family = parseFontFamily(primaryUrl);
    if (family) {
      vars.push(`--font-gabarito: ${family}`);
      vars.push(`--font-primary: ${family}`);
    }
  }

  if (secondaryUrl) {
    const family = parseFontFamily(secondaryUrl);
    if (family) {
      vars.push(`--font-inter: ${family}`);
      vars.push(`--font-secondary: ${family}`);
    }
  }

  return vars.length > 0 ? `:root { ${vars.join("; ")} }` : "";
}

/**
 * Server component — injects merchant theme as inline CSS variables (SSR).
 *
 * When a storefront has a theme_config:
 *   - CSS variables are written into a <style> tag on the server (no flash / FOUC)
 *   - Custom Google Fonts are preloaded and loaded via <link> tags
 *
 * When there is no theme_config the component renders children unchanged,
 * leaving all default CSS variable values in globals.css intact.
 */
export default function SessionThemeWrapper({
  children,
  sessionThemeConfig,
  themeMode,
}: SessionThemeWrapperProps) {
  if (!sessionThemeConfig) {
    return (
      <>
        <ThemeModeSync themeMode={themeMode} />
        {children}
      </>
    );
  }

  const { primaryUrl, secondaryUrl } = extractFontUrls(sessionThemeConfig);
  const themeCss = generateSessionThemeCSS(sessionThemeConfig, themeMode);
  const fontVarsCss = generateFontVarsCSS(primaryUrl, secondaryUrl);
  const inlineCSS = [fontVarsCss, themeCss].filter(Boolean).join(" ");

  return (
    <>
      <ThemeModeSync themeMode={themeMode} />
      {/* Preload fonts to prevent flash of unstyled text */}
      {primaryUrl && <link rel="preload" href={primaryUrl} as="style" />}
      {secondaryUrl && <link rel="preload" href={secondaryUrl} as="style" />}

      {/* Load fonts */}
      {primaryUrl && <link rel="stylesheet" href={primaryUrl} />}
      {secondaryUrl && <link rel="stylesheet" href={secondaryUrl} />}

      {/* Inject CSS variables — runs before paint, no jitter */}
      {inlineCSS && (
        <style dangerouslySetInnerHTML={{ __html: inlineCSS }} />
      )}

      {children}
    </>
  );
}
