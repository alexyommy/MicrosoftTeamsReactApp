import { useEffect, useState } from "react";
import { app } from "@microsoft/teams-js";
import type { Theme } from "@fluentui/react-components";
import {
  teamsLightTheme,
  teamsDarkTheme,
  teamsHighContrastTheme,
} from "@fluentui/react-components";

export interface TeamsState {
  /** True once teams-js has initialized (i.e. we are running inside Teams). */
  inTeams: boolean;
  /** False until initialization has been attempted, then true forever. */
  ready: boolean;
  context?: app.Context;
  theme: Theme;
}

function themeFor(name?: string): Theme {
  switch (name) {
    case "dark":
      return teamsDarkTheme;
    case "contrast":
      return teamsHighContrastTheme;
    default:
      return teamsLightTheme;
  }
}

/**
 * Initializes the Teams JS SDK (v2: `app.initialize()`, the successor of the
 * old `microsoftTeams.initialize()`), grabs the Teams context, and follows
 * theme changes. Falls back gracefully so the same build also runs in a plain
 * browser tab, which makes local development much faster.
 */
export function useTeams(): TeamsState {
  const [state, setState] = useState<TeamsState>({
    inTeams: false,
    ready: false,
    theme: teamsLightTheme,
  });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        await app.initialize();
        const context = await app.getContext();
        if (cancelled) return;
        setState({
          inTeams: true,
          ready: true,
          context,
          theme: themeFor(context.app.theme),
        });
        app.registerOnThemeChangeHandler((theme) => {
          setState((prev) => ({ ...prev, theme: themeFor(theme) }));
        });
        // Tell Teams the tab finished loading (removes the spinner).
        app.notifySuccess();
      } catch {
        // Not running inside Teams — browser dev mode.
        if (!cancelled) {
          setState({ inTeams: false, ready: true, theme: teamsLightTheme });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
