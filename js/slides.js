/*
 * The deck's content. This is the only file most decks need to change.
 * Every layout is shown once below, filled with Game of Books content.
 * Field reference: references/slide-types.md in the illuminated-deck skill.
 *
 * Inline markup in any text: *italic*  **accent**   ("\n\n" = new paragraph)
 */
window.DECK = {
  meta: {
    title: "AI and Writing",
    transition: "page",        // page | ink | candle | fade  (any slide can override)
    timeOfDay: "auto",         // auto follows the viewer's clock; or "dawn" | "day" | "dusk" | "night" | an hour
    // music: "audio/theme.mp3", // optional: your own file instead of the original generated soundtrack
  },

  // Chips and sigils look labels up here (keys are Game of Books trope ids).
  glossary: {
    "chosen-one": { label: "Chosen One", sigil: "star" },
    "coming-of-age": { label: "Coming of Age", sigil: "tree" },
    "court-intrigue": { label: "Court Intrigue", sigil: "crown" },
    "cozy": { label: "Cozy Fantasy", sigil: "cup" },
    "dragons": { label: "Dragons", sigil: "dragon" },
    "dreamlike-literary": { label: "Dreamlike & Literary", sigil: "moon" },
    "epic-quest": { label: "Epic Quest", sigil: "compass" },
    "faerie": { label: "Faerie & the Fair Folk", sigil: "mushroom" },
    "fairy-tale-retelling": { label: "Fairy-Tale Retelling", sigil: "rose" },
    "found-family": { label: "Found Family", sigil: "flame" },
    "good-vs-evil": { label: "Good vs. Evil", sigil: "sun" },
    "gothic-horror": { label: "Gothic & Eerie", sigil: "candle" },
    "grimdark": { label: "Grimdark", sigil: "skull" },
    "high-seas": { label: "High Seas", sigil: "anchor" },
    "historical-fantasy": { label: "Historical Fantasy", sigil: "scroll" },
    "humor": { label: "Humor", sigil: "mask" },
    "magic-school": { label: "Magic School", sigil: "tower" },
    "mystery": { label: "Mystery", sigil: "eye" },
    "myths-and-legends": { label: "Myths & Legends", sigil: "bolt" },
    "non-european-settings": { label: "Beyond Europe", sigil: "globe" },
    "portal-world": { label: "Portal to Another World", sigil: "door" },
    "rogues-and-thieves": { label: "Rogues & Thieves", sigil: "key" },
    "romance": { label: "Romance", sigil: "heart" },
    "sword-and-sorcery": { label: "Sword & Sorcery", sigil: "sword" },
    "talking-animals": { label: "Talking Animals", sigil: "fox" },
    "urban-fantasy": { label: "Urban Fantasy", sigil: "lantern" },
    "war-and-armies": { label: "War & Armies", sigil: "shield" },
    "witchcraft": { label: "Witchcraft", sigil: "potion" },
    "young-readers": { label: "Young-Reader Friendly", sigil: "book" },
  },

  slides: [
    {
      type: "title",
      kicker: "My Journey with",
      title: "Humanities in the Age of AI",
      subtitle: "A reflection on the road so far, and the road ahead.",
      notes: "Welcome. This is my reflection on Humanities in the Age of AI: where I came from, what I enjoyed, what was hard, what I learned and where I go next.",
    },
    {
      type: "chapter",
      numeral: "I",
      title: "The Road Here",
      subtitle: "From a news article to a PhD.",
    },
    {
      type: "journey",
      title: "My background",
      traveller: true,
      steps: [
        { title: "2018", at: [400, 300], label: "below", text: "First contact with AI, writing a news article on AI in the creative industries.", sigil: "quill" },
        { title: "A few years later", at: [262, 872], label: "above", text: "Worked as a human in the loop, training an AI model.", sigil: "eye" },
        { title: "Courses", at: [1150, 716], label: "below", text: "Training and online courses rekindled my interest in AI and writing.", sigil: "book" },
        { title: "2026", at: [1540, 236], label: "below", text: "Studying a PhD to research AI and Writing.", sigil: "tower" },
      ],
      notes: "2018: my first contact with artificial intelligence, while writing a news article about AI in the creative industries. A few years later I worked as a human in the loop, training an AI model. I took several training and online courses about AI, which rekindled my interest in researching the intersection of AI with creative work, particularly writing, which is my passion. In 2026 I am studying a PhD to research AI and Writing.",
    },
    {
      type: "chapter",
      numeral: "II",
      title: "Humanities in the Age of AI",
      subtitle: "What I enjoyed.",
    },
    {
      type: "cards",
      title: "Three things I enjoyed",
      hint: "Turn a card to read it",
      items: [
        { title: "Readings", sigil: "book", back: "Noble's and Tyrangiel's books had very **contrasting views** on AI." },
        { title: "Interactivity", sigil: "flame", back: "Very encouraging to **receive feedback** on my work and to share my views with colleagues." },
        { title: "Practical Assignments", sigil: "quill", back: "Two games built with AI: **Game of Books** and **Manuscript Mission**." },
      ],
    },
    {
      type: "reveal",
      title: "Two assignments, made real",
      items: [
        { title: "Game of Books", sigil: "book", text: "A fantasy book recommender combining my own interests and creative input with **AI's skill** to develop an interactive quiz." },
        { title: "Manuscript Mission", sigil: "scroll", text: "A game inspired by a personal project of mine, turned real thanks to **AI's developing skill** and my **creative insight**." },
      ],
    },
    {
      type: "embed",
      kicker: "Play the original",
      title: "Game of Books",
      src: "games/gameofbooks/index.html",
      sigil: "book",
      notes: "The real Game of Books, playable here: press Begin the quest, answer the ten questions, and get five fantasy books matched to your favourite tropes.",
    },
    {
      type: "embed",
      kicker: "Play the original",
      title: "Manuscript Mission",
      src: "games/manuscriptmission/index.html",
      sigil: "scroll",
      notes: "The real Manuscript Mission, from its first page: tap the cover to open the manuscript and read the story, then find the escaped illustrations and return each to its book (Bestiary, Alchemy Codex or Herbarium).",
    },
    {
      type: "chapter",
      numeral: "III",
      title: "Trials & Lessons",
      subtitle: "What was hard, and what it taught me.",
    },
    {
      type: "text",
      title: "Challenges",
      body: "Deciding what to do when you have a **wealth of data and AI skills** to build upon.\n\nOvercoming **AI's own limitations**.",
      image: "images/character-chat.jpg",
      size: 52,
      notes: "Pictured: Character Chat, a chat with Libby the book elf, whose mind is a small language model that runs in the browser.",
    },
    {
      type: "quote",
      quote: "How to use AI as a tool for creative work, and the importance of the human's role in filtering and modeling this content to the best possible outcome.",
      by: "Lessons learned",
      transition: "ink",
    },
    {
      type: "bullets",
      title: "Next steps",
      build: true,
      items: [
        { text: "Researching **AI and Writing**", sigil: "book" },
        { text: "Studying **AI prompts**", sigil: "quill" },
        { text: "Working with AI tools in **other creative projects**", sigil: "wand" },
      ],
    },
    {
      type: "end",
      title: "Fin",
      subtitle: "Thank you.",
      traveller: true,
      transition: "candle",
    },
  ],
};
