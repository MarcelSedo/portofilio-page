// Miss Wren's Home for Misplaced Masterpieces – game data.
//
// The cards themselves come from your Wikidata deck (passed in as a prop).
// Everything here is hand-written extra material that Wikidata does not give us:
//   - LEDGER: the 4-point ledger card and the small print under the loupe, keyed by card id.
//   - LETTERS: hand-written patrons' letters (generated ones come from pool.ts + generate.ts).
//   - PAINTINGS: public-domain paintings for the Gallery puzzles (Wikimedia Commons).
//   - CURIOS: treasures of British culture that patrons send for the cabinet.
// Facts were checked by hand; anything a player could dispute should be fixed here, not in code.
// Rule: no option or small print may give away a year.

export type Kind = "book" | "art" | "music" | "stage" | "film" | "architecture" | "history";

/** The shape of a card in your existing deck file (fame 1–100, hand rows 1–5). */
export interface CardInput {
  id: string;
  title: string;
  year: number;
  creator: string;
  kind: string;
  fame: number;
  genre?: string;
}

export interface Card {
  id: string;
  title: string;
  year: number;
  creator: string;
  kind: Kind;
  /** 0–100 */
  fame: number;
  genre?: string;
}

export const KIND_INFO: Record<Kind, { label: string; frame: string; by: string }> = {
  book: { label: "Literature", frame: "Bookplate", by: "Written by" },
  art: { label: "Fine Art", frame: "Gilt frame", by: "By" },
  music: { label: "Music", frame: "Score sheet", by: "By" },
  stage: { label: "Stage", frame: "Playbill", by: "By" },
  film: { label: "Cinema", frame: "Ticket", by: "Directed by" },
  architecture: { label: "Architecture", frame: "Elevation", by: "Designed by" },
  history: { label: "The Chronicle", frame: "Newspaper", by: "With" },
};


const KINDS = new Set<Kind>(["book", "art", "music", "stage", "film", "architecture", "history"]);

/**
 * Cleans the deck: hand rows with fame 1–5 are put on the 1–100 scale,
 * and duplicates (same title and creator) are dropped.
 */
export function normalizeCards(input: CardInput[]): Card[] {
  const seen = new Set<string>();
  const out: Card[] = [];
  for (const c of input) {
    const key = `${c.title}|${c.creator}`.toLowerCase().replace(/[^a-z0-9|]/g, "");
    if (seen.has(key)) continue;
    seen.add(key);
    let kind: Kind = KINDS.has(c.kind as Kind) ? (c.kind as Kind) : "book";
    const fame = c.fame <= 5 ? c.fame * 20 : Math.min(100, c.fame);
    out.push({ id: c.id, title: c.title, year: c.year, creator: c.creator, kind, fame, ...(c.genre ? { genre: c.genre } : {}) });
  }
  return out;
}

/* --------------------------------------------------------------------------- Ledger + loupe */

export interface LedgerQuestion {
  label: string;
  options: [string, string, string, string];
  /** index of the right option */
  answer: number;
}

export interface LedgerEntry {
  /** Small print, readable only under the loupe. Never a year. */
  print: string;
  q: [LedgerQuestion, LedgerQuestion, LedgerQuestion, LedgerQuestion];
}

const q = (label: string, right: string, ...wrong: [string, string, string]): LedgerQuestion => ({
  label,
  options: [right, ...wrong],
  answer: 0,
});

export const LEDGER: Record<string, LedgerEntry> = {
  Q1065493: {
    print: "Painted in two stages, riverbank first, then the figure. The sitter, Elizabeth Siddal, posed in a bath warmed by lamps. Presented to the nation by Sir Henry Tate.",
    q: [
      q("Movement", "Pre-Raphaelite Brotherhood", "Romanticism", "Vorticism", "Aestheticism"),
      q("Form", "Narrative painting", "Portrait", "Seascape", "Still life"),
      q("Subject", "A scene from Hamlet", "Arthurian legend", "Classical myth", "Modern London life"),
      q("Painted beside", "The Hogsmill River, Surrey", "The Thames at Chelsea", "Lake Windermere", "The Avon at Stratford"),
    ],
  },
  "x-art-the-lady-of-shalott": {
    print: "After a poem by Alfred, Lord Tennyson. Three candles burn beside her; two have gone out. Presented to the nation by Sir Henry Tate.",
    q: [
      q("Movement", "Later Pre-Raphaelite", "Vorticism", "Baroque", "Pop Art"),
      q("Form", "Narrative painting", "Portrait", "Landscape", "Still life"),
      q("Subject", "Arthurian legend", "Classical myth", "Scripture", "Modern life"),
      q("Inspired by", "A poem by Tennyson", "A play by Shakespeare", "A novel by Dickens", "The Bible"),
    ],
  },
  Q2366825: {
    print: "First shown as Landscape: Noon. A friend gave it the nickname it is known by. Won a gold medal at the Paris Salon.",
    q: [
      q("Movement", "Romanticism", "Pre-Raphaelite Brotherhood", "Vorticism", "Pop Art"),
      q("Form", "Landscape", "Portrait", "History painting", "Still life"),
      q("River", "The Stour", "The Thames", "The Avon", "The Severn"),
      q("Painted near", "Flatford Mill, Suffolk", "Salisbury Cathedral", "Hampstead Heath", "Tintern Abbey"),
    ],
  },
  Q257580: {
    print: "Part of the Turner Bequest to the nation. The old warship being towed away had fought in Nelson's fleet.",
    q: [
      q("Movement", "Romanticism", "Pre-Raphaelite Brotherhood", "Neoclassicism", "Vorticism"),
      q("Form", "Marine painting", "Portrait", "Genre scene", "Still life"),
      q("Subject", "A warship towed away to be broken up", "A naval battle at night", "A royal yacht race", "A shipwreck off Cornwall"),
      q("The ship had fought at", "Trafalgar", "Waterloo", "Bunker Hill", "Jutland"),
    ],
  },
  Q2339059: {
    print: "Look closely and a hare runs ahead of the engine. Part of the Turner Bequest.",
    q: [
      q("Movement", "Romanticism", "Pre-Raphaelite Brotherhood", "Vorticism", "Pop Art"),
      q("Form", "Landscape", "Portrait", "Interior", "Still life"),
      q("Railway", "The Great Western Railway", "The Midland Railway", "The Stockton and Darlington", "The London Underground"),
      q("Bridge", "Maidenhead Railway Bridge", "Tower Bridge", "The Forth Bridge", "Clifton Suspension Bridge"),
    ],
  },
  Q604761: {
    print: "A homage to Anthony van Dyck. Its sale to an American collector caused public dismay when it left Britain.",
    q: [
      q("Era", "Georgian", "Tudor", "Victorian", "Edwardian"),
      q("Form", "Full-length portrait", "Landscape", "Conversation piece", "Miniature"),
      q("The boy wears", "Seventeenth-century costume", "Highland dress", "Naval uniform", "A Roman toga"),
      q("Homage to", "Anthony van Dyck", "Rembrandt", "Rubens", "Titian"),
    ],
  },
  Q2317837: {
    print: "Its painter was born in Zurich. The canvas caused a sensation at the Royal Academy and was soon copied in prints.",
    q: [
      q("Movement", "Romanticism", "Pre-Raphaelite Brotherhood", "Vorticism", "Pop Art"),
      q("Medium", "Oil on canvas", "Fresco", "Watercolour", "Etching"),
      q("Subject", "A demon crouched on a sleeping woman", "A witches' sabbath", "A shipwreck", "A haunted abbey"),
      q("Painter born in", "Switzerland", "Scotland", "Holland", "Wales"),
    ],
  },
  Q1757920: {
    print: "The door has no handle on the outside. A later version toured the world and now hangs in St Paul's Cathedral.",
    q: [
      q("Movement", "Pre-Raphaelite Brotherhood", "Romanticism", "Vorticism", "Aestheticism"),
      q("Form", "Religious allegory", "Landscape", "Portrait", "Genre scene"),
      q("Source", "The Book of Revelation", "The Gospel of Luke", "The Book of Genesis", "The Psalms"),
      q("Christ carries", "A lantern", "A shepherd's crook", "A lamb", "A cross"),
    ],
  },
  Q182961: {
    print: "First issued in three volumes. The title page called it 'an autobiography'.",
    q: [
      q("Era", "Victorian", "Regency", "Georgian", "Edwardian"),
      q("Form", "First-person Bildungsroman", "Epistolary novel", "Verse novel", "Satire"),
      q("The house", "Thornfield Hall", "Pemberley", "Manderley", "Bleak House"),
      q("Published as", "Currer Bell", "Ellis Bell", "Acton Bell", "George Eliot"),
    ],
  },
  Q202975: {
    print: "Told to a tenant, Mr Lockwood, mostly by the housekeeper Nelly Dean.",
    q: [
      q("Era", "Victorian", "Regency", "Georgian", "Edwardian"),
      q("Form", "Frame narrative", "Epistolary novel", "Stream of consciousness", "Picaresque"),
      q("Setting", "The Yorkshire moors", "The Cornish coast", "The Lake District", "The Scottish Highlands"),
      q("Published as", "Ellis Bell", "Currer Bell", "Acton Bell", "Boz"),
    ],
  },
  Q150827: {
    print: "Begun as a ghost-story contest with Byron and Percy Shelley by Lake Geneva. First published anonymously.",
    q: [
      q("Movement", "Romanticism", "Modernism", "Aestheticism", "Realism"),
      q("Form", "Gothic novel", "Comedy of manners", "Picaresque", "Satire"),
      q("Subtitle", "The Modern Prometheus", "The Last Man", "The Monk", "The Vampyre"),
      q("Conceived by", "Lake Geneva", "Whitby harbour", "The Bath assembly rooms", "Edinburgh Castle"),
    ],
  },
  Q41542: {
    print: "Its author managed the Lyceum Theatre in London for the actor Henry Irving.",
    q: [
      q("Era", "Victorian", "Regency", "Georgian", "Edwardian"),
      q("Form", "Told in letters and diaries", "One narrator throughout", "Verse epic", "Stream of consciousness"),
      q("The Count lands at", "Whitby", "Dover", "Brighton", "Liverpool"),
      q("The vampire hunter", "Abraham Van Helsing", "Sherlock Holmes", "Victor Frankenstein", "Allan Quatermain"),
    ],
  },
  Q164974: {
    print: "First appeared in monthly parts in Bentley's Miscellany, signed with a pen name.",
    q: [
      q("Form", "Serialised novel", "Verse novel", "Epistolary novel", "Short story"),
      q("Setting", "London's workhouses and slums", "The Yorkshire moors", "Regency Bath", "The Lake District"),
      q("Leader of the boy thieves", "Fagin", "Magwitch", "Uriah Heep", "Scrooge"),
      q("Author's pen name", "Boz", "Currer Bell", "Lewis Carroll", "Ellis Bell"),
    ],
  },
  Q62879: {
    print: "Published at the author's own expense, it sold out within days.",
    q: [
      q("Era", "Victorian", "Regency", "Georgian", "Edwardian"),
      q("Form", "Novella", "Epic poem", "Stage play", "Epistolary novel"),
      q("The miser", "Ebenezer Scrooge", "Uriah Heep", "Mr Micawber", "Silas Marner"),
      q("His visitors", "Marley and three spirits", "Seven dwarfs", "Two angels", "A headless horseman"),
    ],
  },
  Q92640: {
    print: "First told on a rowing trip on the Thames near Oxford. Pictures by John Tenniel.",
    q: [
      q("Era", "Victorian", "Regency", "Georgian", "Edwardian"),
      q("Form", "Literary nonsense", "Gothic novel", "Moral fable", "Picaresque"),
      q("Illustrator", "John Tenniel", "Arthur Rackham", "E. H. Shepard", "Beatrix Potter"),
      q("Written for", "Alice Liddell", "Alice Keppel", "Alice Meynell", "Ellen Terry"),
    ],
  },
  Q28754: {
    print: "Dictated, as its author had gone blind. First issued in ten books, later rearranged into twelve.",
    q: [
      q("Era", "Restoration", "Elizabethan", "Victorian", "Romantic"),
      q("Form", "Epic poem in blank verse", "Sonnet sequence", "Verse drama", "Ballad"),
      q("Subject", "The Fall of Man", "The death of King Arthur", "The Trojan War", "The Spanish Armada"),
      q("Source", "The Book of Genesis", "The Book of Revelation", "The Book of Exodus", "The Psalms"),
    ],
  },
  Q41567: {
    print: "The longest role in all of Shakespeare. First played by the Lord Chamberlain's Men.",
    q: [
      q("Era", "Elizabethan", "Restoration", "Victorian", "Georgian"),
      q("Form", "Revenge tragedy", "Comedy", "History play", "Masque"),
      q("Setting", "Elsinore, Denmark", "Verona", "Scotland", "Venice"),
      q("Famous prop", "A jester's skull", "A strawberry-spotted handkerchief", "A casket of lead", "A pound of flesh"),
    ],
  },
  Q130283: {
    print: "Superstitious actors call it 'the Scottish play' rather than say its name backstage.",
    q: [
      q("Era", "Jacobean", "Elizabethan", "Restoration", "Victorian"),
      q("Form", "Tragedy", "Comedy", "Romance", "Masque"),
      q("Setting", "Scotland", "Denmark", "Rome", "Venice"),
      q("Source", "Holinshed's Chronicles", "Plutarch's Lives", "Ovid's Metamorphoses", "Boccaccio's Decameron"),
    ],
  },
  Q830501: {
    print: "Subtitled A Trivial Comedy for Serious People. Opened at St James's Theatre in London.",
    q: [
      q("Era", "Victorian", "Regency", "Georgian", "Edwardian"),
      q("Form", "Comedy of manners", "Revenge tragedy", "Kitchen-sink drama", "Opera"),
      q("The baby was found in", "A handbag", "A hatbox", "A laundry basket", "A picnic hamper"),
      q("At which station", "Victoria", "Paddington", "Euston", "King's Cross"),
    ],
  },
  Q303508: {
    print: "Each movement takes the astrological character of a planet. First heard at a private performance in London.",
    q: [
      q("Form", "Orchestral suite", "Opera", "Oratorio", "String quartet"),
      q("Movements", "Seven", "Five", "Nine", "Twelve"),
      q("Left out", "Earth", "Mars", "Saturn", "Neptune"),
      q("Inspired by", "Astrology", "A voyage into space", "Greek tragedy", "A Hardy novel"),
    ],
  },
  Q934028: {
    print: "Fourteen sketches of the composer's friends 'pictured within'. The ninth portrays his editor August Jaeger.",
    q: [
      q("Form", "Orchestral variations", "Symphony", "Opera", "Oratorio"),
      q("Best-known variation", "Nimrod", "Mars", "Jupiter", "Hallelujah"),
      q("Each variation portrays", "One of his friends", "A member of the royal family", "A famous poet", "A planet"),
      q("Composer's home county", "Worcestershire", "Cornwall", "Yorkshire", "Kent"),
    ],
  },
  Q207732: {
    print: "The words were compiled from the Bible by Charles Jennens. First performed in Dublin.",
    q: [
      q("Era", "Baroque", "Romantic", "Classical", "Modernist"),
      q("Form", "Oratorio", "Opera", "Symphony", "Ballet"),
      q("Famous chorus", "Hallelujah", "Zadok the Priest", "Rule, Britannia!", "Jerusalem"),
      q("First performed in", "Dublin", "London", "Bath", "Edinburgh"),
    ],
  },
  Q278596: {
    print: "The king liked it so much it was played over and over on the river journey.",
    q: [
      q("Era", "Baroque", "Romantic", "Classical", "Modernist"),
      q("Form", "Orchestral suites", "Oratorio", "Opera", "Mass"),
      q("First played", "On barges on the Thames", "In Westminster Abbey", "On a battlefield", "At Vauxhall Gardens"),
      q("For", "King George I", "Queen Anne", "King William III", "King George III"),
    ],
  },
  Q208460: {
    print: "Written on the Scottish island of Jura. Its author's real name was Eric Blair.",
    q: [
      q("Form", "Dystopian novel", "Comedy of manners", "Gothic novel", "Fable"),
      q("Setting", "Airstrip One", "Erewhon", "Utopia", "Lilliput"),
      q("Official language", "Newspeak", "Nadsat", "Esperanto", "Quenya"),
      q("The room everyone fears", "Room 101", "Room 237", "Room 42", "Room 13"),
    ],
  },
  Q1396889: {
    print: "Its original subtitle was A Fairy Story. Its author's real name was Eric Blair.",
    q: [
      q("Form", "Allegorical novella", "Epic poem", "Gothic novel", "Stage play"),
      q("An allegory of", "The Russian Revolution", "The French Revolution", "The English Civil War", "The Wars of the Roses"),
      q("The pig who seizes power", "Napoleon", "Boxer", "Benjamin", "Moses"),
      q("The farm's first name", "Manor Farm", "Cold Comfort Farm", "Ambridge Farm", "Mudfog Farm"),
    ],
  },
  Q74287: {
    print: "The author drew its maps and dust jacket himself. He taught Anglo-Saxon at Oxford.",
    q: [
      q("Form", "Fantasy novel", "Gothic novel", "Epistolary novel", "Satire"),
      q("The dragon", "Smaug", "Glaurung", "Fafnir", "Norbert"),
      q("The burglar", "Bilbo Baggins", "Frodo Baggins", "Samwise Gamgee", "Peregrin Took"),
      q("Subtitle", "There and Back Again", "The Return of the King", "A Long-Expected Party", "The Road Goes Ever On"),
    ],
  },
  Q752584: {
    print: "Published by the Hogarth Press, which the author ran with her husband Leonard.",
    q: [
      q("Movement", "Modernism", "Romanticism", "Aestheticism", "Realism"),
      q("Form", "Stream of consciousness", "Epistolary novel", "Picaresque", "Frame narrative"),
      q("Setting", "One June day in London", "A summer in Cornwall", "A Yorkshire winter", "A voyage to India"),
      q("She is preparing", "A party", "A wedding", "A funeral", "A journey"),
    ],
  },
  Q6511: {
    print: "Published in Paris by Sylvia Beach of the Shakespeare and Company bookshop.",
    q: [
      q("Movement", "Modernism", "Romanticism", "Aestheticism", "Realism"),
      q("Form", "Stream of consciousness", "Epistolary novel", "Verse novel", "Picaresque"),
      q("Setting", "A single day in Dublin", "A year in Paris", "A voyage to Trieste", "A week in London"),
      q("Modelled on", "Homer's Odyssey", "Virgil's Aeneid", "Dante's Inferno", "Ovid's Metamorphoses"),
    ],
  },
  "x-book-the-waste-land": {
    print: "Dedicated to Ezra Pound, 'il miglior fabbro', who cut the draft hard.",
    q: [
      q("Movement", "Modernism", "Romanticism", "Aestheticism", "Metaphysical poetry"),
      q("Form", "Long poem in five parts", "Sonnet sequence", "Verse drama", "Ballad"),
      q("'The cruellest month'", "April", "November", "February", "August"),
      q("Dedicated to", "Ezra Pound", "W. B. Yeats", "James Joyce", "Virginia Woolf"),
    ],
  },
  Q271830: {
    print: "Written for the screen by Graham Greene. Anton Karas's zither theme became a hit record.",
    q: [
      q("Genre", "Film noir", "Musical", "Western", "Costume drama"),
      q("Setting", "Post-war Vienna", "Berlin", "Paris", "Rome"),
      q("The theme is played on", "A zither", "Bagpipes", "A harpsichord", "A theremin"),
      q("Harry Lime is played by", "Orson Welles", "Cary Grant", "Laurence Olivier", "James Mason"),
    ],
  },
  Q501105: {
    print: "Adapted from a novel by John Buchan; the film added a woman handcuffed to the hero.",
    q: [
      q("Genre", "Spy thriller", "Musical", "Western", "Costume drama"),
      q("The hero", "Richard Hannay", "James Bond", "Harry Lime", "Bulldog Drummond"),
      q("The chase crosses", "The Scottish Highlands", "Cornwall", "The Lake District", "The Welsh valleys"),
      q("Based on a novel by", "John Buchan", "Arthur Conan Doyle", "Graham Greene", "Somerset Maugham"),
    ],
  },
  Q103569: {
    print: "Shot at Shepperton Studios. The creature was designed by the Swiss artist H. R. Giger.",
    q: [
      q("Genre", "Science-fiction horror", "Western", "Musical", "Costume drama"),
      q("The ship", "Nostromo", "Enterprise", "Discovery", "Serenity"),
      q("The survivor", "Ellen Ripley", "Sarah Connor", "Leia Organa", "Dana Scully"),
      q("Creature designed by", "H. R. Giger", "Ray Harryhausen", "Stan Winston", "Jim Henson"),
    ],
  },
  Q187745: {
    print: "Six minutes long and without a chorus. Recorded partly at Rockfield Studios in Wales.",
    q: [
      q("Band", "Queen", "Pink Floyd", "The Who", "Led Zeppelin"),
      q("Form", "Mock-operatic rock song", "Folk ballad", "Punk anthem", "Disco single"),
      q("Album", "A Night at the Opera", "A Day at the Races", "News of the World", "Jazz"),
      q("Written by", "Freddie Mercury", "Brian May", "Roger Taylor", "John Deacon"),
    ],
  },
  "x-music-the-dark-side-of-the-moon": {
    print: "Recorded at Abbey Road Studios. Hipgnosis designed its famous cover.",
    q: [
      q("Band", "Pink Floyd", "Genesis", "Yes", "Deep Purple"),
      q("Genre", "Progressive rock", "Punk", "Britpop", "Skiffle"),
      q("The cover shows", "A prism splitting light", "A pig over Battersea", "A zebra crossing", "A banana"),
      q("Studio", "Abbey Road", "Rockfield", "Olympic", "Sun Studio"),
    ],
  },
  Q169226: {
    print: "Its crowded cover was designed by Peter Blake and Jann Haworth.",
    q: [
      q("Band", "The Beatles", "The Rolling Stones", "The Kinks", "The Who"),
      q("Genre", "Psychedelic rock", "Punk", "Britpop", "Skiffle"),
      q("Cover by", "Peter Blake", "David Hockney", "Andy Warhol", "Bridget Riley"),
      q("Studio", "Abbey Road", "Rockfield", "Trident", "Sun Studio"),
    ],
  },
};

/** Loupe text for cards without a ledger entry: a clue to the kind, never to the year. */
export function fallbackPrint(card: Card): string {
  const where: Record<Kind, string> = {
    book: "A printer's colophon, worn away. Catalogued in the Literature drawer.",
    art: "A dealer's label on the stretcher, partly torn. Catalogued among the Fine Art.",
    music: "A pencilled note on the score: 'first parts copied by hand'.",
    stage: "A playbill corner, the theatre's name smudged by rain.",
    film: "A studio stamp on the reel can, the date scratched off.",
    architecture: "An architect's elevation, the title block torn off where the date was written.",
    history: "A newspaper cutting, the masthead date carefully clipped away.",
  };
  return where[card.kind];
}

/* --------------------------------------------------------------------------- Patrons' letters */

export interface LetterCandidate {
  title: string;
  creator: string;
  kind: Kind;
  fits: boolean;
}

export interface Letter {
  id: string;
  patron: string;
  address: string;
  /** paragraphs; *word* is shown in bold */
  body: string[];
  candidates: LetterCandidate[];
  theses: { text: string; right: boolean }[];
  hint: string;
  pieces: number;
  curio: string;
  seconds: number;
}

const cand = (title: string, creator: string, kind: Kind, fits: boolean): LetterCandidate => ({ title, creator, kind, fits });

export const LETTERS: Letter[] = [
  {
    id: "ashworth-gothic",
    patron: "Lady Constance Ashworth",
    address: "Ashworth Hall, Northamptonshire",
    body: [
      "On Friday we hold a *Gothic evening* and I require *three works* to set the mood: something to make the guests look over their shoulders.",
      "I must insist on *nothing painted*. My husband believes canvases attract the damp, and I have long since stopped arguing.",
      "Do include a line on why they belong together. The vicar will ask.",
    ],
    candidates: [
      cand("Frankenstein", "Mary Shelley", "book", true),
      cand("Dracula", "Bram Stoker", "book", true),
      cand("The Nightmare", "Henry Fuseli", "art", false),
      cand("Pride and Prejudice", "Jane Austen", "book", false),
      cand("The Castle of Otranto", "Horace Walpole", "book", true),
      cand("Jerusalem", "Hubert Parry", "music", false),
      cand("Carmilla", "Sheridan Le Fanu", "book", true),
      cand("The Lady of Shalott", "John William Waterhouse", "art", false),
      cand("Messiah", "George Frideric Handel", "music", false),
    ],
    theses: [
      { text: "Each turns terror inward: the monster we make, the guest we let in, the house that keeps its secrets.", right: true },
      { text: "Each mourns a vanished rural England swept away by industry and the railway.", right: false },
      { text: "Each is a satire on the marriage market of polite society.", right: false },
    ],
    hint: "The Nightmare is as Gothic as they come, but it is painted.",
    pieces: 14,
    curio: "jet-brooch",
    seconds: 90,
  },
  {
    id: "pemberton-sea",
    patron: "Colonel Hugh Pemberton",
    address: "The Admiralty Club, Pall Mall",
    body: [
      "The old shipmates dine on Tuesday. We want *the sea and the Navy*, and we want it *without a single book*: half of us cannot see the print any more.",
      "Three works, Miss Wren. Paintings or music will do nicely.",
    ],
    candidates: [
      cand("The Fighting Temeraire", "J. M. W. Turner", "art", true),
      cand("Rule, Britannia!", "Thomas Arne", "music", true),
      cand("The Battle of Trafalgar", "J. M. W. Turner", "art", true),
      cand("Treasure Island", "Robert Louis Stevenson", "book", false),
      cand("The Hay Wain", "John Constable", "art", false),
      cand("Lord Jim", "Joseph Conrad", "book", false),
      cand("H.M.S. Pinafore", "Gilbert and Sullivan", "stage", true),
      cand("Water Music", "George Frideric Handel", "music", false),
      cand("The Rime of the Ancient Mariner", "Samuel Taylor Coleridge", "book", false),
    ],
    theses: [
      { text: "Britain imagined itself through its Navy: these works celebrate sea power, poke fun at it and mourn its passing.", right: true },
      { text: "Each mourns the end of sail and the coming of steam.", right: false },
      { text: "Each was made to celebrate the single victory at Trafalgar.", right: false },
    ],
    hint: "Treasure Island, Lord Jim and the Ancient Mariner are of the sea, but they are books. Water Music and the Hay Wain are rivers.",
    pieces: 16,
    curio: "nelson-button",
    seconds: 90,
  },
  {
    id: "ottery-nursery",
    patron: "The Reverend Mr Septimus Ottery",
    address: "St Swithin's Vicarage, Hampshire",
    body: [
      "The Sunday school wants a *reading corner*. I should like *three books for children*, all *first published while Queen Victoria was on the throne*.",
      "Nothing older, if you please, and nothing newer. The bishop is particular about reigns.",
    ],
    candidates: [
      cand("A Christmas Carol", "Charles Dickens", "book", true),
      cand("Alice's Adventures in Wonderland", "Lewis Carroll", "book", true),
      cand("Treasure Island", "Robert Louis Stevenson", "book", true),
      cand("The Wind in the Willows", "Kenneth Grahame", "book", false),
      cand("Gulliver's Travels", "Jonathan Swift", "book", false),
      cand("Peter Pan", "J. M. Barrie", "stage", false),
      cand("The Jungle Book", "Rudyard Kipling", "book", true),
      cand("The Tale of Peter Rabbit", "Beatrix Potter", "book", false),
      cand("The Hobbit", "J. R. R. Tolkien", "book", false),
    ],
    theses: [
      { text: "Victorian Britain helped invent the modern children's book: stories written to delight, not only to instruct.", right: true },
      { text: "Each was written above all to teach children Christian morals.", right: false },
      { text: "Each began as a tale told aloud to one particular child.", right: false },
    ],
    hint: "Peter Rabbit, The Wind in the Willows and Peter Pan all came just after the old Queen died.",
    pieces: 14,
    curio: "hymn-book",
    seconds: 90,
  },
  {
    id: "featherstonehaugh-soiree",
    patron: "Mrs Arabella Featherstonehaugh",
    address: "Belgrave Square, London",
    body: [
      "My musical soirée needs *three pieces without words*, for my guests talk through anything with words. All must be by *British composers* and *written after 1900*.",
      "Do pronounce my name Fanshaw, dear. Everyone does eventually.",
    ],
    candidates: [
      cand("The Lark Ascending", "Ralph Vaughan Williams", "music", true),
      cand("The Planets", "Gustav Holst", "music", true),
      cand("Cello Concerto", "Edward Elgar", "music", true),
      cand("Enigma Variations", "Edward Elgar", "music", false),
      cand("Messiah", "George Frideric Handel", "music", false),
      cand("Jerusalem", "Hubert Parry", "music", false),
      cand("Fantasia on a Theme by Thomas Tallis", "Ralph Vaughan Williams", "music", true),
      cand("Zadok the Priest", "George Frideric Handel", "music", false),
      cand("In the Bleak Midwinter", "Gustav Holst", "music", false),
    ],
    theses: [
      { text: "An English musical renaissance: composers turned to landscape, folk song and the heavens for a voice of their own.", right: true },
      { text: "Each was written to mourn the dead of the Great War.", right: false },
      { text: "Each sets a well-loved English poem to music.", right: false },
    ],
    hint: "The Enigma Variations just miss the new century. Messiah, Zadok, Jerusalem and the carol all have words.",
    pieces: 15,
    curio: "savoy-score",
    seconds: 90,
  },
  {
    id: "lyle-pictures",
    patron: "Mr Cuthbert Lyle",
    address: "The Electric Palace, Hastings",
    body: [
      "Our film society plans a season of *British pictures made after the war and before 1960*. Three titles, please.",
      "No spies in dinner jackets, and nothing the projectionist calls 'that desert one'.",
    ],
    candidates: [
      cand("The Third Man", "Carol Reed", "film", true),
      cand("Kind Hearts and Coronets", "Robert Hamer", "film", true),
      cand("The Ladykillers", "Alexander Mackendrick", "film", true),
      cand("The 39 Steps", "Alfred Hitchcock", "film", false),
      cand("Lawrence of Arabia", "David Lean", "film", false),
      cand("Dr. No", "Terence Young", "film", false),
      cand("The Bridge on the River Kwai", "David Lean", "film", true),
      cand("The Lady Vanishes", "Alfred Hitchcock", "film", false),
      cand("A Hard Day's Night", "Richard Lester", "film", false),
    ],
    theses: [
      { text: "Post-war British cinema found its voice in dark wit and moral shadow, from Ealing comedy to Vienna's ruins.", right: true },
      { text: "Each was adapted from a hit West End play.", right: false },
      { text: "Each was shot entirely on location in London.", right: false },
    ],
    hint: "The 39 Steps and The Lady Vanishes are pre-war. Dr. No, the desert one and the Beatles came after 1960.",
    pieces: 15,
    curio: "picture-ticket",
    seconds: 90,
  },
  {
    id: "quill-pseudonyms",
    patron: "Miss Dorothea Quill",
    address: "The Ladies' Literary Circle, Bath",
    body: [
      "Our Circle meets on Thursday to honour *novels by women that first appeared under a man's name*. Three volumes for the table, if you please.",
      "Mrs Pettigrew insists that 'anonymous' counts. It does not. Nor does a lady who signed her own name, however bravely.",
    ],
    candidates: [
      cand("Jane Eyre", "Charlotte Brontë", "book", true),
      cand("Wuthering Heights", "Emily Brontë", "book", true),
      cand("Middlemarch", "George Eliot", "book", true),
      cand("The Tenant of Wildfell Hall", "Anne Brontë", "book", true),
      cand("Pride and Prejudice", "Jane Austen", "book", false),
      cand("Frankenstein", "Mary Shelley", "book", false),
      cand("Mrs Dalloway", "Virginia Woolf", "book", false),
      cand("North and South", "Elizabeth Gaskell", "book", false),
      cand("Cranford", "Elizabeth Gaskell", "book", false),
    ],
    theses: [
      { text: "A man's name let a woman's novel be judged on its pages rather than on its author.", right: true },
      { text: "Each author was the daughter of a clergyman.", right: false },
      { text: "Each first appeared as a serial in a magazine.", right: false },
    ],
    hint: "Austen and Mary Shelley published anonymously, not under a man's name. Gaskell's books came out unsigned or 'by the author of Mary Barton', and Woolf used her own name.",
    pieces: 14,
    curio: "lace-glove",
    seconds: 90,
  },
  {
    id: "finch-dons",
    patron: "Professor Aldous Finch",
    address: "Merton Street, Oxford",
    body: [
      "The Senior Common Room wishes to show, at last, that we are not all dull. I propose *other worlds invented by men who taught at Oxford*.",
      "Not merely men who studied here. Half of England studied here. I mean men who held a post and marked essays.",
    ],
    candidates: [
      cand("Alice's Adventures in Wonderland", "Lewis Carroll", "book", true),
      cand("The Hobbit", "J. R. R. Tolkien", "book", true),
      cand("The Lion, the Witch and the Wardrobe", "C. S. Lewis", "book", true),
      cand("The Lord of the Rings", "J. R. R. Tolkien", "book", true),
      cand("Watership Down", "Richard Adams", "book", false),
      cand("Peter Pan", "J. M. Barrie", "stage", false),
      cand("The Wind in the Willows", "Kenneth Grahame", "book", false),
      cand("The Jungle Book", "Rudyard Kipling", "book", false),
      cand("Gulliver's Travels", "Jonathan Swift", "book", false),
    ],
    theses: [
      { text: "Scholars of logic, language and old literature built new worlds in their spare hours.", right: true },
      { text: "Each began as a tale told to the author's own children.", right: false },
      { text: "Each won the Carnegie Medal.", right: false },
    ],
    hint: "Richard Adams studied at Oxford but became a civil servant, not a don. Barrie, Grahame, Kipling and Swift never held an Oxford post.",
    pieces: 14,
    curio: "pince-nez",
    seconds: 90,
  },
  {
    id: "gage-coronation",
    patron: "Sir Percival Gage",
    address: "Gage Court, Shropshire",
    body: [
      "The county is to celebrate the new reign, and I am to choose the music. I want *only music written for a coronation in Westminster Abbey*.",
      "No river parties and no fireworks, however royal. And none of that hymn the Women's Institute sings.",
    ],
    candidates: [
      cand("Zadok the Priest", "George Frideric Handel", "music", true),
      cand("I Was Glad", "Hubert Parry", "music", true),
      cand("Crown Imperial", "William Walton", "music", true),
      cand("Orb and Sceptre", "William Walton", "music", true),
      cand("Music for the Royal Fireworks", "George Frideric Handel", "music", false),
      cand("Water Music", "George Frideric Handel", "music", false),
      cand("Jerusalem", "Hubert Parry", "music", false),
      cand("Pomp and Circumstance March No. 1", "Edward Elgar", "music", false),
      cand("The Lark Ascending", "Ralph Vaughan Williams", "music", false),
    ],
    theses: [
      { text: "Each was written to crown a monarch in Westminster Abbey.", right: true },
      { text: "Each was composed by a Master of the King's Music.", right: false },
      { text: "Each was first played on the Thames.", right: false },
    ],
    hint: "The Fireworks and the Water Music were royal entertainments, not crownings. Jerusalem and the Pomp and Circumstance march were written for other occasions.",
    pieces: 14,
    curio: "coronation-medal",
    seconds: 90,
  },
  {
    id: "brackenbury-seaside",
    patron: "Mrs Winifred Brackenbury",
    address: "The Grand Hotel, Scarborough",
    body: [
      "The hotel's new tea room needs pictures, and the manager agrees with me that they ought to show *the English coast*.",
      "Rivers will not do, dear Miss Wren. Guests can see a river at home.",
    ],
    candidates: [
      cand("Ramsgate Sands (Life at the Seaside)", "William Powell Frith", "art", true),
      cand("Pegwell Bay, Kent – a Recollection of October 5th 1858", "William Dyce", "art", true),
      cand("Weymouth Bay", "John Constable", "art", true),
      cand("Fishermen at Sea", "J. M. W. Turner", "art", true),
      cand("The Hay Wain", "John Constable", "art", false),
      cand("Ophelia", "John Everett Millais", "art", false),
      cand("Rain, Steam and Speed", "J. M. W. Turner", "art", false),
      cand("Mr and Mrs Andrews", "Thomas Gainsborough", "art", false),
      cand("The Blue Boy", "Thomas Gainsborough", "art", false),
    ],
    theses: [
      { text: "The coast drew British painters to light and weather, and later to the holiday crowds.", right: true },
      { text: "Each was painted for the Royal Navy.", right: false },
      { text: "Each shows a royal visit to the seaside.", right: false },
    ],
    hint: "The Hay Wain and Ophelia are by a river and a stream, and Rain, Steam and Speed crosses the Thames at Maidenhead. The Gainsboroughs never leave dry land.",
    pieces: 14,
    curio: "scallop-shell",
    seconds: 90,
  },
  {
    id: "trott-irish-wit",
    patron: "Mr Barnaby Trott",
    address: "The Theatre Royal, Drury Lane",
    body: [
      "Our management plans a season in honour of *Irish-born playwrights who conquered the London stage*. I need three comedies for the bill.",
      "My leading lady says Mr Coward was 'practically Irish'. He was born in Teddington.",
    ],
    candidates: [
      cand("The Importance of Being Earnest", "Oscar Wilde", "stage", true),
      cand("Pygmalion", "George Bernard Shaw", "stage", true),
      cand("The School for Scandal", "Richard Brinsley Sheridan", "stage", true),
      cand("She Stoops to Conquer", "Oliver Goldsmith", "stage", true),
      cand("Private Lives", "Noël Coward", "stage", false),
      cand("An Inspector Calls", "J. B. Priestley", "stage", false),
      cand("Look Back in Anger", "John Osborne", "stage", false),
      cand("Journey's End", "R. C. Sherriff", "stage", false),
      cand("The Mousetrap", "Agatha Christie", "stage", false),
    ],
    theses: [
      { text: "For two centuries, Irish wit sharpened the comedy of the London stage.", right: true },
      { text: "Each was banned by the Lord Chamberlain.", right: false },
      { text: "Each opened at the Globe.", right: false },
    ],
    hint: "Coward, Priestley, Osborne, Sherriff and Christie were all born in England.",
    pieces: 14,
    curio: "green-room-teacup",
    seconds: 90,
  },
  {
    id: "fitzwilliam-scots",
    patron: "Lord Ambrose Fitzwilliam",
    address: "Fitzwilliam House, Edinburgh",
    body: [
      "Edinburgh is tired of hearing that London invented the adventure story. I want a shelf of *adventures and romances by Scottish-born writers*.",
      "Where the tale is set does not concern me. Where the author was born does.",
    ],
    candidates: [
      cand("Treasure Island", "Robert Louis Stevenson", "book", true),
      cand("Ivanhoe", "Walter Scott", "book", true),
      cand("Peter Pan", "J. M. Barrie", "stage", true),
      cand("The Thirty-Nine Steps", "John Buchan", "book", true),
      cand("Dracula", "Bram Stoker", "book", false),
      cand("Robinson Crusoe", "Daniel Defoe", "book", false),
      cand("The Jungle Book", "Rudyard Kipling", "book", false),
      cand("Great Expectations", "Charles Dickens", "book", false),
      cand("Wuthering Heights", "Emily Brontë", "book", false),
    ],
    theses: [
      { text: "Scottish storytellers turned romance and adventure into something the whole world read.", right: true },
      { text: "Each is set in Scotland.", right: false },
      { text: "Each first appeared in Blackwood's Magazine.", right: false },
    ],
    hint: "Stoker was Irish and Kipling was born in Bombay. Defoe, Dickens and Emily Brontë were English.",
    pieces: 14,
    curio: "pocket-compass",
    seconds: 90,
  },
  {
    id: "stokes-experiment",
    patron: "Miss Hermione Stokes",
    address: "The Lit & Phil, Newcastle upon Tyne",
    body: [
      "Our society would like an evening on *science in British art and fiction*: works whose very subject is an experiment or an invention.",
      "Love stories, however scientific the gentleman, do not count.",
    ],
    candidates: [
      cand("An Experiment on a Bird in the Air Pump", "Joseph Wright of Derby", "art", true),
      cand("A Philosopher Lecturing on the Orrery", "Joseph Wright of Derby", "art", true),
      cand("Frankenstein", "Mary Shelley", "book", true),
      cand("The Time Machine", "H. G. Wells", "book", true),
      cand("The Hay Wain", "John Constable", "art", false),
      cand("Pride and Prejudice", "Jane Austen", "book", false),
      cand("Ophelia", "John Everett Millais", "art", false),
      cand("Jane Eyre", "Charlotte Brontë", "book", false),
      cand("The Blue Boy", "Thomas Gainsborough", "art", false),
    ],
    theses: [
      { text: "The age of experiment fed the imagination of painters and novelists alike.", right: true },
      { text: "Each was commissioned by the Royal Society.", right: false },
      { text: "Each is set in Derby.", right: false },
    ],
    hint: "Constable, Austen, Millais, Charlotte Brontë and Gainsborough had other matters in mind.",
    pieces: 14,
    curio: "brass-orrery",
    seconds: 90,
  },
];

/* --------------------------------------------------------------------------- Curios */

export type CurioIcon =
  | "folio" | "dictionary" | "blake" | "programme" | "record" | "alice" | "kelmscott" | "sketchbook"
  | "bronte" | "photo" | "vase" | "textile" | "hogarth" | "messiah" | "cloud";

/** Treasures of British culture that grateful patrons send for the Home's cabinet. (Ids are kept from the old curios, so saves carry over.) */
export interface Curio {
  id: string;
  name: string;
  year: string;
  icon: CurioIcon;
  note: string;
}

export const CURIOS: Curio[] = [
  { id: "jet-brooch", name: "Shakespeare's First Folio", year: "1623", icon: "folio", note: "Thirty-six plays, eighteen of them printed nowhere else. Lady Ashworth has read the comedies and ‘skimmed the rest’." },
  { id: "nelson-button", name: "Johnson's Dictionary", year: "1755", icon: "dictionary", note: "Both volumes. The Colonel looked up ‘oats’ and has not stopped quoting it since." },
  { id: "hymn-book", name: "Blake's Songs of Innocence and of Experience", year: "1794", icon: "blake", note: "Printed and coloured by hand by William and Catherine Blake. No two copies are quite alike." },
  { id: "savoy-score", name: "A Savoy Theatre programme", year: "1885", icon: "programme", note: "From the first run of The Mikado. Someone has written ‘encore!’ in the margin three times." },
  { id: "picture-ticket", name: "A first pressing of Please Please Me", year: "1963", icon: "record", note: "The Beatles' first LP, on the black-and-gold Parlophone label. Miss Wren owns no gramophone and intends to keep it that way." },
  { id: "raven-quill", name: "Alice's Adventures Under Ground, in facsimile", year: "1886", icon: "alice", note: "Lewis Carroll's handwritten first version, with his own drawings. The original he gave to Alice Liddell herself." },
  { id: "globe-token", name: "The Kelmscott Chaucer", year: "1896", icon: "kelmscott", note: "William Morris's great book, with woodcuts after Burne-Jones. It weighs about as much as a small dog." },
  { id: "archive-key", name: "A Turner sketchbook", year: "c. 1830", icon: "sketchbook", note: "Pocket-sized, water-stained and full of skies. Several pages are mostly weather." },
  { id: "lace-glove", name: "A Brontë little book", year: "c. 1830", icon: "bronte", note: "Smaller than a matchbox, written by the young Brontës in letters too tiny to read without a glass." },
  { id: "pince-nez", name: "A Julia Margaret Cameron portrait", year: "1867", icon: "photo", note: "Soft focus, entirely on purpose. The sitter held still for several minutes and looks it." },
  { id: "coronation-medal", name: "Wedgwood's Portland Vase", year: "1790", icon: "vase", note: "One of the first jasperware copies of the Roman glass vase. The soft brush only, never the hard one." },
  { id: "scallop-shell", name: "A length of Strawberry Thief", year: "1883", icon: "textile", note: "William Morris's chintz, printed in indigo. The thieving thrushes are said to be the ones from his own garden." },
  { id: "green-room-teacup", name: "Hogarth's A Rake's Progress", year: "1735", icon: "hogarth", note: "All eight engravings. Tom Rakewell ends in Bedlam; Lord Fitzwilliam calls it ‘a warning to nephews’." },
  { id: "pocket-compass", name: "An early score of Handel's Messiah", year: "1767", icon: "messiah", note: "From the first printing of the full score. The Hallelujah chorus has been played from it once too often." },
  { id: "brass-orrery", name: "A Constable cloud study", year: "1822", icon: "cloud", note: "Oil on paper, painted on Hampstead Heath. On the back he noted the date, the hour and the wind." },
];

/** A curio given for map and timeline milestones, in this order. */
export const MILESTONE_CURIOS = ["raven-quill", "globe-token", "archive-key"];

/* --------------------------------------------------------------------------- Paintings for puzzles */

export type PerkId = "lamp10" | "ledgerEasy" | "freeLoupe" | "extraCheck" | "doublePieces" | "softMistakes" | "letterTime" | "mapTime";

export interface Painting {
  id: string;
  title: string;
  artist: string;
  /** Wikimedia Commons file name. Served through Special:FilePath. */
  file: string;
  cols: number;
  rows: number;
  /** fallback colours while the image loads or if it fails */
  tint: [string, string, string];
  perk: { id: PerkId; name: string; text: string };
}

/** Puzzle sizes grow as you go. Files marked "verified" were checked on Commons. */
export const PAINTINGS: Painting[] = [
  {
    id: "hay-wain",
    title: "The Hay Wain",
    artist: "John Constable",
    file: "John Constable - The Hay Wain (1821).jpg", // verified
    cols: 12,
    rows: 8,
    tint: ["#7d97ad", "#c7c3a0", "#5b6e3a"],
    perk: { id: "ledgerEasy", name: "Constable's Patience", text: "The ledger card offers one fewer wrong answer per line." },
  },
  {
    id: "temeraire",
    title: "The Fighting Temeraire",
    artist: "J. M. W. Turner",
    file: "The Fighting Temeraire, JMW Turner, National Gallery.jpg", // verified
    cols: 12,
    rows: 8,
    tint: ["#3a5672", "#f2c26a", "#7a5a34"],
    perk: { id: "lamp10", name: "The Temeraire's Tow", text: "+10 seconds of lamplight at the start of every expedition." },
  },
  {
    id: "ophelia",
    title: "Ophelia",
    artist: "John Everett Millais",
    file: "John Everett Millais - Ophelia - Google Art Project.jpg", // verified
    cols: 15,
    rows: 10,
    tint: ["#2f4a3a", "#6a7a3a", "#1b2e22"],
    perk: { id: "freeLoupe", name: "Siddal's Steady Hand", text: "The first look through the loupe each round costs no lamplight." },
  },
  {
    id: "shalott",
    title: "The Lady of Shalott",
    artist: "John William Waterhouse",
    file: "John William Waterhouse - The Lady of Shalott - Google Art Project.jpg", // verified
    cols: 15,
    rows: 10,
    tint: ["#2e4a52", "#3a5a3a", "#163a3e"],
    perk: { id: "extraCheck", name: "The Mirror Crack'd", text: "Checking the Map of Connections costs 5 seconds instead of 10." },
  },
  {
    id: "rain-steam",
    title: "Rain, Steam and Speed",
    artist: "J. M. W. Turner",
    file: "Turner - Rain, Steam and Speed - National Gallery file.jpg", // verified
    cols: 16,
    rows: 12,
    tint: ["#c9b27a", "#8a7a5a", "#4a3a2a"],
    perk: { id: "doublePieces", name: "Full Steam", text: "Patrons' letters pay double pieces." },
  },
  {
    id: "blue-boy",
    title: "The Blue Boy",
    artist: "Thomas Gainsborough",
    file: "Thomas Gainsborough - The Blue Boy (1770).jpg", // verified
    cols: 12,
    rows: 16,
    tint: ["#2a3a52", "#4a6a8a", "#3a2a1a"],
    perk: { id: "softMistakes", name: "Gainsborough's Grace", text: "A misfiled card on the timeline costs 3 seconds instead of 5." },
  },
  {
    id: "nightmare",
    title: "The Nightmare",
    artist: "Henry Fuseli",
    file: "John Henry Fuseli - The Nightmare.JPG", // verified
    cols: 20,
    rows: 15,
    tint: ["#1a120a", "#7a2a1a", "#d8c8a0"],
    perk: { id: "letterTime", name: "Sleepless Nights", text: "+30 seconds on every patron's letter." },
  },
  {
    id: "air-pump",
    title: "An Experiment on a Bird in the Air Pump",
    artist: "Joseph Wright of Derby",
    file: "An Experiment on a Bird in an Air Pump by Joseph Wright of Derby, 1768.jpg", // verified
    cols: 20,
    rows: 16,
    tint: ["#120c06", "#8a6a3a", "#f2d8a0"],
    perk: { id: "mapTime", name: "By Candlelight", text: "+40 seconds on every Map of Connections." },
  },
];

export const paintingUrl = (p: Painting, width = 1600) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.file)}?width=${width}`;

/* --------------------------------------------------------------------------- Miss Wren */

export const WREN_LINES = [
  "Mind the binding on the folios, dear. Damp air from the Thames warps vellum faster than careless hands.",
  "A date is never a mere numeral; it is the company a work kept when the ink was still wet.",
  "Every era leaves fingerprints in its cadence: Augustan symmetry, Romantic tempest, modernist fracture.",
  "Use the loupe sparingly. Lamplight is dearer than you think.",
  "A painting is never lost, only scattered. Gather the pieces and it comes home.",
  "Patrons are like weather, dear. Read the letter twice before you open a drawer.",
];
