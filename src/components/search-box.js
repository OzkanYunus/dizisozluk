/**
 * Creates the search box element and returns { element, input }.
 * @param {(word: string) => void} onSearch - called when user presses Enter
 */
export function createSearchBox(onSearch) {
    const container = document.createElement('div');
    container.className = 'search-box';

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Type a word and press Enter…';
    input.className = 'search-input';
    input.autocomplete = 'off';
    input.spellcheck = false;

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const word = input.value.trim();
            if (word) onSearch(word);
        }
    });

    container.appendChild(input);
    return { element: container, input };
}