// Which picture a work gets. No images are downloaded: every work is drawn from a small set of
// motifs, chosen by its kind and genre (a horror film, a crime novel, a seascape, a punk single).
// Rules go from the most specific to the most general: a hand list of ids, then the maker, then words
// in the title, then the year. Unknown works fall back to a sensible motif for their kind.

import type { Kind } from "./data";

export type Motif =
  // books
  | "poetry" | "legend" | "gothic" | "romance" | "society" | "crime" | "spy" | "adventure" | "scifi"
  | "dystopia" | "fantasy" | "children" | "modernist" | "chronicle" | "science" | "comic"
  // stage
  | "tragedy" | "comedy" | "royal" | "musical" | "operetta" | "ballet" | "mystery" | "magic" | "drama"
  // music
  | "choral" | "anthem" | "orchestral" | "early" | "folk" | "rock" | "metal" | "pop" | "psych" | "punk" | "synth" | "indie" | "soul"
  // film
  | "action" | "mountain" | "cartoon" | "farce" | "horror" | "noir" | "love" | "saucer" | "sport" | "war" | "spotlight" | "castle"
  // painting and design
  | "portrait" | "landscape" | "seascape" | "myth" | "modern" | "sculpture" | "street" | "game" | "candle" | "city"
  // history
  | "broadcast" | "map" | "paperback" | "plane" | "nhs" | "skylon" | "helix" | "football" | "web" | "tunnel" | "sheep" | "wheel" | "torch"
  // architecture
  | "stones" | "cathedral" | "portico" | "dome" | "bridge" | "tower" | "concrete" | "glasshouse" | "terrace";

export interface MotifInput {
  id?: string;
  title: string;
  creator: string;
  kind: Kind;
  year?: number;
  genre?: string;
}

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));
const surname = (creator: string) => creator.split("&")[0].trim().split(" ").slice(-1)[0].toLowerCase();

/* ------------------------------------------------------------------ history: one picture per event */
const HISTORY: Record<string, Motif> = {
  "bbc-founded-1922": "broadcast",
  "london-tube-map-1933": "map",
  "penguin-books-1935": "paperback",
  "battle-of-britain-1940": "plane",
  "nhs-founded-1948": "nhs",
  "festival-of-britain-1951": "skylon",
  "coronation-elizabeth-ii-1953": "royal",
  "dna-double-helix-1953": "helix",
  "england-world-cup-1966": "football",
  "concorde-first-flight-1969": "plane",
  "world-wide-web-cern-1989": "web",
  "channel-tunnel-opens-1994": "tunnel",
  "dolly-the-sheep-1996": "sheep",
  "london-eye-2000": "wheel",
  "london-2012-olympics-2012": "torch",
};

/* ------------------------------------------------------------------ books */
const BOOK_TITLES: [string[], Motif][] = [
  [["sonnet", "venus and adonis", "lucrece", "lyrical ballads", "ancient mariner", "kubla khan", "ozymandias", "childe harold", "don juan", "songs of innocence", "waste land", "jabberwocky", "canterbury tales", "paradise lost", "four quartets", "the flea", "death, be not proud", "sun rising", "the collar", "easter wings", "love (iii)", "coy mistress", "the garden", "horatian ode", "tintern", "nightingale", "endymion", "st agnes", "prelude", "lonely as a cloud", "prometheus", "west wind", "christabel", "the dunciad", "essay on man", "rape of the lock", "poems and ballads", "atalanta", "songs before sunrise", "trivia", "fables", "lady of shalott"], "poetry"],
  [["kings of britain", "morte d'arthur", "ivanhoe", "black arrow", "faustus"], "legend"],
  [["bridget jones", "pamela", "french lieutenant"], "romance"],
  [["cold comfort farm", "blast", "tarr"], "modernist"],
  [["otranto", "frankenstein", "carmilla", "dracula", "jekyll", "dorian gray", "canterville", "monkey's paw", "rebecca", "udolpho", "the italian", "romance of the forest", "the last man", "valperga", "jewel of seven stars", "white worm"], "gothic"],
  [["sherlock", "study in scarlet", "sign of four", "baskervilles", "moonstone", "styles", "roger ackroyd", "orient express", "then there were none", "brighton rock", "girl on the train", "curious incident", "whose body", "strong poison", "gaudy night", "black dudley", "police at the funeral", "sweet danger"], "crime"],
  [["casino royale", "live and let die", "from russia", "dr. no", "spy who came", "day of the jackal", "thirty-nine steps", "secret agent", "scarlet pimpernel", "prisoner of zenda"], "spy"],
  [["robinson crusoe", "gulliver", "treasure island", "solomon's mines", "she:", "kim", "jungle book", "heart of darkness", "lord jim", "three men in a boat", "lord of the flies", "kidnapped"], "adventure"],
  [["time machine", "war of the worlds", "invisible man", "dr moreau", "flatland", "triffids", "childhood's end", "space odyssey", "rama", "hitchhiker", "restaurant at the end", "mortal engines", "never let me go", "cloud atlas", "new atlantis"], "scifi"],
  [["brave new world", "nineteen eighty-four", "animal farm", "clockwork orange", "v for vendetta", "utopia", "judge dredd", "2000 ad"], "dystopia"],
  [["hobbit", "lord of the rings", "silmarillion", "lion, the witch", "prince caspian", "horse and his boy", "magician's nephew", "colour of magic", "light fantastic", "mort", "northern lights", "subtle knife", "harry potter", "good omens", "american gods", "sandman", "howl's moving castle", "coraline", "watership down"], "fantasy"],
  [["alice's adventures", "looking-glass", "goldilocks", "peter rabbit", "winnie-the-pooh", "wind in the willows", "black beauty", "fauntleroy", "little princess", "secret garden", "peter and wendy", "happy prince", "dalmatians", "chocolate factory", "the bfg", "the witches", "matilda"], "children"],
  [["watchmen"], "comic"],
  [["decline and fall", "i, claudius", "pillars of the earth", "wolf hall", "areopagitica", "pilgrim's progress", "homage to catalonia", "down and out", "eminent victorians", "queen victoria", "elizabeth and essex"], "chronicle"],
  [["origin of species", "brief history of time"], "science"],
];
const BOOK_MAKERS: Record<string, Motif> = {
  austen: "romance", richardson: "romance", fielding: "society", defoe: "adventure", sterne: "society", thackeray: "society", dickens: "society", gaskell: "society",
  eliot: "society", hardy: "society", brontë: "romance", trollope: "society", collins: "crime", doyle: "crime", christie: "crime", sayers: "crime", allingham: "crime",
  fleming: "spy", carré: "spy", forsyth: "spy", buchan: "spy", conrad: "adventure", haggard: "adventure", stevenson: "adventure", kipling: "adventure",
  wells: "scifi", clarke: "scifi", wyndham: "scifi", orwell: "dystopia", huxley: "dystopia", tolkien: "fantasy", lewis: "fantasy", pratchett: "fantasy", rowling: "fantasy",
  pullman: "fantasy", gaiman: "fantasy", dahl: "children", milne: "children", potter: "children", carroll: "children", burnett: "children",
  woolf: "modernist", joyce: "modernist", lawrence: "modernist", forster: "modernist", rushdie: "modernist", rhys: "modernist", ishiguro: "society", mcewan: "society",
  waugh: "society", greene: "crime", golding: "adventure", smith: "society", welsh: "society", amis: "society", sillitoe: "society", braine: "society",
  radcliffe: "gothic", shelley: "gothic", stoker: "gothic", fanu: "gothic", walpole: "gothic", swift: "adventure", pope: "poetry", gay: "poetry", donne: "poetry",
  herbert: "poetry", marvell: "poetry", wordsworth: "poetry", coleridge: "poetry", keats: "poetry", byron: "poetry", swinburne: "poetry", pater: "modernist",
  strachey: "chronicle", wilde: "gothic", gibbons: "comic", moore: "comic",
};

/* ------------------------------------------------------------------ stage */
const STAGE_TITLES: [string[], Motif][] = [
  [["hamlet", "macbeth", "othello", "king lear", "romeo and juliet", "julius caesar", "antony and cleopatra", "salome", "equus", "amadeus", "murder in the cathedral", "blasted", "duchess of malfi", "white devil", "doctor faustus", "jew of malta", "tamburlaine", "devil's law-case"], "tragedy"],
  [["richard iii", "henry v", "saint joan", "six"], "royal"],
  [["evita", "cats", "phantom of the opera", "mamma mia", "billy elliot", "matilda the musical", "rocky horror", "beggar's opera"], "musical"],
  [["pinafore", "pirates of penzance", "mikado", "peter grimes"], "operetta"],
  [["swan lake"], "ballet"],
  [["mousetrap", "inspector calls", "woman in black", "birthday party", "caretaker", "cocktail party"], "mystery"],
  [["tempest", "peter pan", "blithe spirit", "cursed child", "war horse", "midsummer night"], "magic"],
];
const STAGE_COMEDY = ["shrew", "merchant of venice", "as you like it", "much ado", "twelfth night", "volpone", "alchemist", "bartholomew", "way of the world", "love for love", "double dealer", "country wife", "plain dealer", "love in a wood", "man of mode", "she would if", "comical revenge", "she stoops", "school for scandal", "windermere", "ideal husband", "earnest", "warren's profession", "arms and the man", "superman", "pygmalion", "heartbreak house", "private lives", "noises off", "abigail's party", "educating rita", "rosencrantz", "arcadia", "history boys", "jerusalem", "top girls"];

/* ------------------------------------------------------------------ music */
const MUSIC_TITLES: [string[], Motif][] = [
  [["spem in alium", "zadok", "messiah", "bleak midwinter", "jerusalem", "i vow to thee", "ceremony of carols", "war requiem", "song for athene", "child of our time", "belshazzar", "i was glad", "dream of gerontius", "sea symphony"], "choral"],
  [["rule, britannia", "god save the", "land of hope", "lillibullero", "crown imperial", "orb and sceptre", "pomp and circumstance"], "anthem"],
  [["ladye nevells", "flow my tears", "music for a while"], "early"],
  [["dirty old town", "auld lang syne"], "folk"],
];
const MUSIC_MAKERS: Record<string, Motif> = {
  tallis: "choral", byrd: "early", dowland: "early", purcell: "early", handel: "orchestral", arne: "anthem", elgar: "orchestral", holst: "orchestral", williams: "orchestral",
  delius: "orchestral", parry: "choral", bax: "orchestral", ketèlbey: "orchestral", walton: "orchestral", britten: "orchestral", tippett: "choral", addinsell: "orchestral",
  tavener: "choral", beatles: "pop", stones: "rock", who: "rock", zeppelin: "rock", sabbath: "metal", purple: "rock", maiden: "metal", priest: "metal", osbourne: "metal",
  leppard: "metal", queen: "rock", floyd: "psych", harum: "psych", yes: "psych", bowie: "psych", john: "pop", lennon: "pop", richard: "pop", dominos: "rock",
  pistols: "punk", clash: "punk", buzzcocks: "punk", division: "punk", mode: "synth", eurythmics: "synth", prodigy: "synth", gorillaz: "synth", "wham!": "pop", girls: "pop",
  adele: "soul", winehouse: "soul", sheeran: "pop", styles: "pop", lipa: "pop", direction: "pop", gees: "pop", mac: "rock", bush: "pop", police: "rock", straits: "rock",
  blur: "indie", oasis: "indie", pulp: "indie", radiohead: "indie", coldplay: "indie", monkeys: "indie", webber: "pop", maccoll: "folk", burns: "folk",
};

/* ------------------------------------------------------------------ film */
const FILM_GENRES: Record<string, Motif> = {
  action: "action", adventure: "mountain", anim: "cartoon", comedy: "farce", drama: "love", fantasy: "castle", history: "royal", horror: "horror",
  music: "spotlight", noir: "noir", romance: "love", scifi: "saucer", sport: "sport", war: "war",
};
const FILM_TITLES: [string[], Motif][] = [
  [["third man", "39 steps", "lady vanishes"], "noir"],
  [["kind hearts", "ladykillers", "lavender hill", "whisky galore", "white suit", "hue and cry", "titfield", "passport to pimlico"], "farce"],
  [["river kwai", "dam busters"], "war"],
  [["lawrence of arabia"], "mountain"],
  [["dr. no", "goldfinger", "skyfall"], "action"],
  [["hard day's night"], "spotlight"],
];

/* ------------------------------------------------------------------ art */
const ART_MAKERS: Record<string, Motif> = {
  constable: "landscape", gainsborough: "portrait", reynolds: "portrait", hogarth: "portrait", stubbs: "landscape", derby: "candle", fuseli: "myth", blake: "myth",
  turner: "seascape", millais: "myth", rossetti: "portrait", hunt: "myth", brown: "myth", leighton: "myth", "burne-jones": "myth", "alma-tadema": "myth",
  waterhouse: "myth", martin: "landscape", bacon: "modern", lowry: "city", hamilton: "modern", riley: "modern", hepworth: "sculpture", hockney: "modern",
  hirst: "sculpture", freud: "portrait", gormley: "sculpture", emin: "modern", banksy: "street", whiteread: "sculpture", lucas: "sculpture", bomberg: "modern",
  heron: "modern", lanyon: "modern", frost: "modern", nicholson: "modern", lewis: "modern", paolozzi: "modern", auerbach: "modern", kossoff: "modern", wadsworth: "modern", nevinson: "modern", caulfield: "modern", boty: "modern",
  nash: "landscape", piper: "landscape", sutherland: "landscape", gore: "landscape", palmer: "landscape", girtin: "landscape", cotman: "landscape", ginner: "city",
  "gaudier-brzeska": "sculpture", bell: "modern", grant: "modern", dyce: "seascape", frith: "seascape",
};
const ART_TITLES: [string[], Motif][] = [
  [["portrait", "lady ", "captain", "blue boy", "children", "duchess", "self-portrait", "mr and mrs", "age of innocence", "shrimp girl", "beata", "bocca", "studies of"], "portrait"],
  [["sea", "bay", "temeraire", "trafalgar", "slave ship", "harbour", "last of england", "fishermen", "sands", "coast", "beach", "splash", "pool"], "seascape"],
  [["hay wain", "cornfield", "park", "cathedral", "market cart", "alps", "carthage", "rain, steam", "hireling shepherd", "autumn leaves", "landscape"], "landscape"],
  [["going to the match", "work"], "city"],
  [["single form", "angel of the north", "physical impossibility", "red stone dancer", "bird swallowing", "spaces", "hieratic head"], "sculpture"],
  [["balloon", "parliament", "love is in the bin"], "street"],
  [["orrery", "air pump", "phosphorus"], "candle"],
];
const GAMES = ["elite", "lemmings", "wipeout", "tomb raider", "grand theft auto", "goldeneye 007", "runescape", "fable", "littlebigplanet", "arkham", "monument valley", "black & white", "donkey kong", "banjo-kazooie", "no man's sky"];

// architecture: the building's type decides its elevation drawing
const ARCH_TITLES: [string[], Motif][] = [
  [["stonehenge", "hadrian"], "stones"],
  [["bridge", "iron bridge"], "bridge"],
  [["castle", "white tower", "hardwick"], "castle"],
  [["st paul", "radcliffe", "albert hall", "sheldonian", "observatory", "pavilion"], "dome"],
  [["portcullis"], "concrete"],
  [["cathedral", "abbey", "minster", "chapel", "church", "st martin", "st giles"], "cathedral"],
  [["crystal palace", "conservatory", "palm house", "eden", "pancras", "paddington", "waterloo", "dome", "aquatics"], "glasshouse"],
  [["crescent", "circus", "terrace", "estate", "park hill", "isokon", "highpoint"], "terrace"],
  [["trellick", "balfron", "national theatre", "festival hall", "physicians", "barbican", "golden lane"], "concrete"],
  [["tower", "shard", "gherkin", "mary axe", "big ben", "column", "liver", "lloyd", "telephone", "cenotaph", "pagoda"], "tower"],
];

export function motifOf(w: MotifInput): Motif {
  const t = w.title.toLowerCase();
  const s = surname(w.creator);
  const creator = w.creator.toLowerCase();
  const byTitle = (list: [string[], Motif][]) => list.find(([words]) => has(t, words))?.[1];
  switch (w.kind) {
    case "history":
      return (w.id && HISTORY[w.id]) || "paperback";
    case "book":
      return byTitle(BOOK_TITLES) ?? BOOK_MAKERS[s] ?? (w.year && w.year < 1800 ? "chronicle" : "society");
    case "stage":
      if (has(t, STAGE_COMEDY)) return "comedy";
      return byTitle(STAGE_TITLES) ?? (creator.includes("sullivan") ? "operetta" : creator.includes("webber") ? "musical" : w.year && w.year < 1700 ? "tragedy" : "drama");
    case "music": {
      const m = byTitle(MUSIC_TITLES) ?? MUSIC_MAKERS[s] ?? MUSIC_MAKERS[creator.replace(/^the /, "").split(" ").slice(-1)[0]];
      if (m) return m;
      if (!w.year) return "pop";
      return w.year < 1900 ? "orchestral" : w.year < 1955 ? "orchestral" : w.year < 1975 ? "rock" : w.year < 1990 ? "synth" : "pop";
    }
    case "film":
      return byTitle(FILM_TITLES) ?? (w.genre ? FILM_GENRES[w.genre] : undefined) ?? (["mackendrick", "crichton", "hamer"].includes(s) ? "farce" : ["fisher", "baker"].includes(s) ? "horror" : s === "guest" ? "saucer" : "love");
    case "architecture":
      return byTitle(ARCH_TITLES) ?? (w.year && w.year > 1930 ? "concrete" : "portico");
    case "art":
      if (has(t, GAMES) && s !== "emin") return "game";
      if (creator === "peter blake" && !t.includes("portrait")) return "modern";
      if (t === "house" || t === "ghost") return "sculpture";
      return byTitle(ART_TITLES) ?? ART_MAKERS[s] ?? (w.year && w.year > 1910 ? "modern" : "portrait");
  }
}

/** A short label printed on the picture, so the motif reads as a genre and not as a clue to the year. */
export const MOTIF_LABEL: Partial<Record<Motif, string>> = {
  stones: "IN STONE", cathedral: "A CHURCH", portico: "A CLASSICAL FRONT", dome: "UNDER A DOME", bridge: "A CROSSING", tower: "A TOWER",
  concrete: "IN CONCRETE", glasshouse: "IN IRON AND GLASS", terrace: "HOUSES IN A ROW",
  gothic: "A TALE OF TERROR", crime: "A MYSTERY", spy: "A THRILLER", adventure: "AN ADVENTURE", scifi: "A SCIENTIFIC ROMANCE", dystopia: "A WARNING",
  fantasy: "A FANTASY", children: "FOR YOUNG READERS", romance: "A ROMANCE", society: "A NOVEL", modernist: "A NOVEL", poetry: "POEMS", legend: "A LEGEND",
  chronicle: "A HISTORY", science: "NATURAL PHILOSOPHY", comic: "A GRAPHIC NOVEL",
  tragedy: "A TRAGEDY", comedy: "A COMEDY", royal: "A HISTORY", musical: "A MUSICAL", operetta: "AN OPERA", ballet: "A BALLET", mystery: "A MYSTERY", magic: "AN ENCHANTMENT", drama: "A NEW PLAY",
  action: "ACTION", mountain: "ADVENTURE", cartoon: "ANIMATION", farce: "COMEDY", horror: "HORROR", noir: "SUSPENSE", love: "DRAMA", saucer: "SCIENCE FICTION",
  sport: "SPORT", war: "WAR", spotlight: "MUSICAL", castle: "FANTASY",
};
