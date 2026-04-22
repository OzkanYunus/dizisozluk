const DICT_BASE = 'https://api.dictionaryapi.dev/api/v2/entries/en/';
const TRANSLATE_BASE = 'https://api.mymemory.translated.net/get';

/**
 * Fetches a word definition from dictionaryapi.dev (always English).
 * @param {string} word
 * @returns {Promise<Array|null>}
 */
export async function fetchDefinition(word) {
    const response = await fetch(DICT_BASE + encodeURIComponent(word));
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    return response.json();
}

/**
 * Translates a text from English to the given target language using MyMemory.
 * Returns null if targetLang is 'en' or on error.
 * @param {string} text
 * @param {string} targetLang - BCP-47 code e.g. 'tr', 'de'
 * @returns {Promise<string|null>}
 */
export async function translateText(text, targetLang) {
    if (!targetLang || targetLang === 'en') return null;
    try {
        const url = `${TRANSLATE_BASE}?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(targetLang)}`;
        const response = await fetch(url);
        if (!response.ok) return null;
        const data = await response.json();
        const translated = data?.responseData?.translatedText;
        // MyMemory returns the original text when it can't translate
        if (!translated || translated === text) return null;
        return translated;
    } catch {
        return null;
    }
}
