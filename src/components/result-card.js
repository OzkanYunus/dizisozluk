/**
 * Creates an empty result card element (hidden by default).
 * @returns {HTMLElement}
 */
export function createResultCard() {
    const card = document.createElement('div');
    card.className = 'result-card';
    card.hidden = true;
    return card;
}

/**
 * Populates the result card with definition data from dictionaryapi.dev.
 * @param {HTMLElement} card
 * @param {Array|null} data        - parsed JSON response array, or null on error
 * @param {string} word            - the searched word (for "not found" message)
 * @param {string|null} translation - translated definition text, or null
 */
export function updateResultCard(card, data, word, translation = null) {
    card.innerHTML = '';

    if (!data || data.length === 0) {
        const msg = document.createElement('p');
        msg.className = 'not-found';
        msg.innerHTML = `No definition found for &#8220;<strong>${escapeHtml(word)}</strong>&#8221;.`;
        card.appendChild(msg);
        card.hidden = false;
        return;
    }

    const entry = data[0];

    const wordEl = document.createElement('h2');
    wordEl.className = 'result-word';
    wordEl.textContent = entry.word;
    card.appendChild(wordEl);

    if (entry.phonetic) {
        const phoneticEl = document.createElement('p');
        phoneticEl.className = 'result-phonetic';
        phoneticEl.textContent = entry.phonetic;
        card.appendChild(phoneticEl);
    }

    // Show translation badge if available
    if (translation) {
        const transEl = document.createElement('p');
        transEl.className = 'definition-translated';
        transEl.textContent = translation;
        card.appendChild(transEl);
    }

    // Show at most 2 meanings
    (entry.meanings || []).slice(0, 2).forEach((meaning) => {
        const section = document.createElement('div');
        section.className = 'meaning-section';

        const posEl = document.createElement('span');
        posEl.className = 'part-of-speech';
        posEl.textContent = meaning.partOfSpeech;
        section.appendChild(posEl);

        const def = (meaning.definitions || [])[0];
        if (def) {
            const defEl = document.createElement('p');
            defEl.className = 'definition';
            defEl.textContent = def.definition;
            section.appendChild(defEl);

            if (def.example) {
                const exEl = document.createElement('p');
                exEl.className = 'example';
                exEl.textContent = `\u201c${def.example}\u201d`;
                section.appendChild(exEl);
            }
        }

        card.appendChild(section);
    });

    card.hidden = false;
}

function escapeHtml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}