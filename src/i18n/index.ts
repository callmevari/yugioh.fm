/**
 * Translations. One JSON file per namespace and language in ./locales/<lang>/<namespace>.json.
 * Keys are "namespace.path.to.text"; values may hold {placeholders}.
 *
 *   tr("board.title")
 *   tr("store.zoneFull", { zone: "HAND", limit: 5 })
 *
 * tr() is a plain function (usable in components, the store and lib code). The whole UI is
 * re-mounted when the language changes (see LocaleBoundary), so no hook is needed to stay in sync.
 * Card names, monster types, attributes, guardian stars and terrain names are game data and are
 * not translated.
 */
import { create } from "zustand";
import es_header from "./locales/es/header.json";
import es_ui from "./locales/es/ui.json";
import es_board from "./locales/es/board.json";
import es_zones from "./locales/es/zones.json";
import es_fusions from "./locales/es/fusions.json";
import es_equips from "./locales/es/equips.json";
import es_terrainPanel from "./locales/es/terrainPanel.json";
import es_support from "./locales/es/support.json";
import es_battle from "./locales/es/battle.json";
import es_picker from "./locales/es/picker.json";
import es_detail from "./locales/es/detail.json";
import es_starPrompt from "./locales/es/starPrompt.json";
import es_cardRules from "./locales/es/cardRules.json";
import es_explorer from "./locales/es/explorer.json";
import es_lab from "./locales/es/lab.json";
import es_mechanics from "./locales/es/mechanics.json";
import es_stars from "./locales/es/stars.json";
import es_terrainGuide from "./locales/es/terrainGuide.json";
import es_magicGuide from "./locales/es/magicGuide.json";
import es_footer from "./locales/es/footer.json";
import es_store from "./locales/es/store.json";
import es_rules from "./locales/es/rules.json";
import es_effects from "./locales/es/effects.json";
import es_analysis from "./locales/es/analysis.json";
import es_keys from "./locales/es/keys.json";
import es_cardPage from "./locales/es/cardPage.json";
import en_header from "./locales/en/header.json";
import en_ui from "./locales/en/ui.json";
import en_board from "./locales/en/board.json";
import en_zones from "./locales/en/zones.json";
import en_fusions from "./locales/en/fusions.json";
import en_equips from "./locales/en/equips.json";
import en_terrainPanel from "./locales/en/terrainPanel.json";
import en_support from "./locales/en/support.json";
import en_battle from "./locales/en/battle.json";
import en_picker from "./locales/en/picker.json";
import en_detail from "./locales/en/detail.json";
import en_starPrompt from "./locales/en/starPrompt.json";
import en_cardRules from "./locales/en/cardRules.json";
import en_explorer from "./locales/en/explorer.json";
import en_lab from "./locales/en/lab.json";
import en_mechanics from "./locales/en/mechanics.json";
import en_stars from "./locales/en/stars.json";
import en_terrainGuide from "./locales/en/terrainGuide.json";
import en_magicGuide from "./locales/en/magicGuide.json";
import en_footer from "./locales/en/footer.json";
import en_store from "./locales/en/store.json";
import en_rules from "./locales/en/rules.json";
import en_effects from "./locales/en/effects.json";
import en_analysis from "./locales/en/analysis.json";
import en_keys from "./locales/en/keys.json";
import en_cardPage from "./locales/en/cardPage.json";
import pt_header from "./locales/pt/header.json";
import pt_ui from "./locales/pt/ui.json";
import pt_board from "./locales/pt/board.json";
import pt_zones from "./locales/pt/zones.json";
import pt_fusions from "./locales/pt/fusions.json";
import pt_equips from "./locales/pt/equips.json";
import pt_terrainPanel from "./locales/pt/terrainPanel.json";
import pt_support from "./locales/pt/support.json";
import pt_battle from "./locales/pt/battle.json";
import pt_picker from "./locales/pt/picker.json";
import pt_detail from "./locales/pt/detail.json";
import pt_starPrompt from "./locales/pt/starPrompt.json";
import pt_cardRules from "./locales/pt/cardRules.json";
import pt_explorer from "./locales/pt/explorer.json";
import pt_lab from "./locales/pt/lab.json";
import pt_mechanics from "./locales/pt/mechanics.json";
import pt_stars from "./locales/pt/stars.json";
import pt_terrainGuide from "./locales/pt/terrainGuide.json";
import pt_magicGuide from "./locales/pt/magicGuide.json";
import pt_footer from "./locales/pt/footer.json";
import pt_store from "./locales/pt/store.json";
import pt_rules from "./locales/pt/rules.json";
import pt_effects from "./locales/pt/effects.json";
import pt_analysis from "./locales/pt/analysis.json";
import pt_keys from "./locales/pt/keys.json";
import pt_cardPage from "./locales/pt/cardPage.json";

export const LOCALES = ["es", "en", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_LABEL: Record<Locale, string> = { es: "ES", en: "EN", pt: "PT" };
export const LOCALE_NAME: Record<Locale, string> = { es: "Español", en: "English", pt: "Português" };
export const DEFAULT_LOCALE: Locale = "es";
export const LOCALE_STORAGE_KEY = "meld-locale";

type Tree = { [key: string]: string | Tree };
const DICT: Record<Locale, Record<string, Tree>> = {
  es: { header: es_header, ui: es_ui, board: es_board, zones: es_zones, fusions: es_fusions, equips: es_equips, terrainPanel: es_terrainPanel, support: es_support, battle: es_battle, picker: es_picker, detail: es_detail, starPrompt: es_starPrompt, cardRules: es_cardRules, explorer: es_explorer, lab: es_lab, mechanics: es_mechanics, stars: es_stars, terrainGuide: es_terrainGuide, magicGuide: es_magicGuide, footer: es_footer, store: es_store, rules: es_rules, effects: es_effects, analysis: es_analysis, keys: es_keys, cardPage: es_cardPage },
  en: { header: en_header, ui: en_ui, board: en_board, zones: en_zones, fusions: en_fusions, equips: en_equips, terrainPanel: en_terrainPanel, support: en_support, battle: en_battle, picker: en_picker, detail: en_detail, starPrompt: en_starPrompt, cardRules: en_cardRules, explorer: en_explorer, lab: en_lab, mechanics: en_mechanics, stars: en_stars, terrainGuide: en_terrainGuide, magicGuide: en_magicGuide, footer: en_footer, store: en_store, rules: en_rules, effects: en_effects, analysis: en_analysis, keys: en_keys, cardPage: en_cardPage },
  pt: { header: pt_header, ui: pt_ui, board: pt_board, zones: pt_zones, fusions: pt_fusions, equips: pt_equips, terrainPanel: pt_terrainPanel, support: pt_support, battle: pt_battle, picker: pt_picker, detail: pt_detail, starPrompt: pt_starPrompt, cardRules: pt_cardRules, explorer: pt_explorer, lab: pt_lab, mechanics: pt_mechanics, stars: pt_stars, terrainGuide: pt_terrainGuide, magicGuide: pt_magicGuide, footer: pt_footer, store: pt_store, rules: pt_rules, effects: pt_effects, analysis: pt_analysis, keys: pt_keys, cardPage: pt_cardPage },
};

export const isLocale = (v: unknown): v is Locale => (LOCALES as readonly unknown[]).includes(v);

export const useLocale = create<{ locale: Locale; setLocale: (l: Locale) => void }>((set) => ({
  locale: DEFAULT_LOCALE,
  setLocale: (locale) => {
    try { window.localStorage.setItem(LOCALE_STORAGE_KEY, locale); } catch { /* private mode: keep it for this visit only */ }
    set({ locale });
  },
}));

const lookup = (locale: Locale, key: string): string | undefined => {
  let node: string | Tree | undefined = DICT[locale];
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = node[part];
  }
  return typeof node === "string" ? node : undefined;
};

/** Text for a key in the current language; falls back to Spanish, then to the key itself. */
export function tr(key: string, vars?: Record<string, string | number>): string {
  const text = lookup(useLocale.getState().locale, key) ?? lookup(DEFAULT_LOCALE, key) ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : text;
}

/** True when the key exists in the given language (used by the consistency check). */
export const hasKey = (locale: Locale, key: string) => lookup(locale, key) !== undefined;

/** Every key of a language, flattened. */
export function allKeys(locale: Locale): string[] {
  const out: string[] = [];
  const walk = (node: Tree, prefix: string) => {
    for (const [k, v] of Object.entries(node)) {
      if (typeof v === "string") out.push(prefix + k);
      else walk(v, prefix + k + ".");
    }
  };
  walk(DICT[locale] as Tree, "");
  return out;
}
