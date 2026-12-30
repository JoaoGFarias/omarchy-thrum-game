// Until every language has the game's own texts, only those that do are offered: half a language is worse than none.
for (const lang of Object.keys(WORDS)) if (!WORDS[lang].goal) { delete WORDS[lang]; delete SHARED_WORDS[lang]; }
