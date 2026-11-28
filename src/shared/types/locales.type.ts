/**
 * The shape of the data for a single locale.
 */
export type LocaleData = Record<string, any>;

/**
 * The shape of a module containing locale data.
 * Each locale is optional so modules can ship translations incrementally.
 */
export type LocalesModule = Partial<Record<'en' | 'fr' | 'ar', LocaleData>>;
