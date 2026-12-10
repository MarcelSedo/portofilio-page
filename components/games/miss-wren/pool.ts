// The pool of movements, makers and works that maps and patrons' letters are drawn from.
// Every game picks a fresh random selection, so no two maps or letters are the same.
// Rules: a maker belongs to one movement only, and no work title appears twice.
// Facts were checked by hand (Dec 2026). Every maker here is British or worked in Britain; fix anything disputed here.

import type { Kind } from "./data";

export type Era = "renaissance" | "c18" | "romantic" | "victorian" | "early20" | "postwar" | "late20";

export interface PoolWork {
  title: string;
  kind: Kind;
}
export interface PoolMaker {
  name: string;
  works: PoolWork[];
}
export interface PoolMovement {
  id: string;
  name: string;
  era: Era;
  /** one true sentence about the movement; also used as a thesis in letters */
  thesis: string;
  makers: PoolMaker[];
}

const b = (title: string): PoolWork => ({ title, kind: "book" });
const a = (title: string): PoolWork => ({ title, kind: "art" });
const m = (title: string): PoolWork => ({ title, kind: "music" });
const s = (title: string): PoolWork => ({ title, kind: "stage" });
const f = (title: string): PoolWork => ({ title, kind: "film" });

export const POOL: PoolMovement[] = [
  {
    id: "jacobean-drama",
    name: "Elizabethan and Jacobean drama",
    era: "renaissance",
    thesis: "The public playhouse made poetry popular: blank verse, revenge, ambition and the supernatural for a paying crowd.",
    makers: [
      { name: "William Shakespeare", works: [s("Hamlet"), s("Macbeth"), s("The Tempest")] },
      { name: "Christopher Marlowe", works: [s("Doctor Faustus"), s("Tamburlaine the Great"), s("The Jew of Malta")] },
      { name: "Ben Jonson", works: [s("Volpone"), s("The Alchemist"), s("Bartholomew Fair")] },
      { name: "John Webster", works: [s("The Duchess of Malfi"), s("The White Devil"), s("The Devil's Law-Case")] },
    ],
  },
  {
    id: "metaphysical",
    name: "Metaphysical poets",
    era: "renaissance",
    thesis: "Wit and argument in verse: far-fetched conceits that bind love, faith and death into a single startling image.",
    makers: [
      { name: "John Donne", works: [b("The Flea"), b("Death, be not proud"), b("The Sun Rising")] },
      { name: "George Herbert", works: [b("The Collar"), b("Easter Wings"), b("Love (III)")] },
      { name: "Andrew Marvell", works: [b("To His Coy Mistress"), b("The Garden"), b("An Horatian Ode")] },
    ],
  },
  {
    id: "restoration-comedy",
    name: "Restoration comedy",
    era: "c18",
    thesis: "When the theatres reopened, wit, fashion and seduction took the stage, with actresses in women's roles for the first time.",
    makers: [
      { name: "William Congreve", works: [s("The Way of the World"), s("Love for Love"), s("The Double Dealer")] },
      { name: "William Wycherley", works: [s("The Country Wife"), s("The Plain Dealer"), s("Love in a Wood")] },
      { name: "George Etherege", works: [s("The Man of Mode"), s("She Would If She Could"), s("The Comical Revenge")] },
    ],
  },
  {
    id: "augustan-satire",
    name: "Augustan satire",
    era: "c18",
    thesis: "Reason sharpened into ridicule: polished verse and prose that mocked folly, pride and politics.",
    makers: [
      { name: "Jonathan Swift", works: [b("Gulliver's Travels"), b("A Modest Proposal"), b("A Tale of a Tub")] },
      { name: "Alexander Pope", works: [b("The Rape of the Lock"), b("The Dunciad"), b("An Essay on Man")] },
      { name: "John Gay", works: [s("The Beggar's Opera"), b("Trivia"), b("Fables")] },
    ],
  },
  {
    id: "romantic-poetry",
    name: "Romantic poetry",
    era: "romantic",
    thesis: "Feeling, imagination and wild nature over reason and order; the poet as a solitary visionary.",
    makers: [
      { name: "William Wordsworth", works: [b("The Prelude"), b("Tintern Abbey"), b("I Wandered Lonely as a Cloud")] },
      { name: "Samuel Taylor Coleridge", works: [b("Kubla Khan"), b("The Rime of the Ancient Mariner"), b("Christabel")] },
      { name: "John Keats", works: [b("Ode to a Nightingale"), b("Endymion"), b("The Eve of St Agnes")] },
      { name: "Lord Byron", works: [b("Don Juan"), b("Childe Harold's Pilgrimage"), b("Manfred")] },
      { name: "Percy Bysshe Shelley", works: [b("Ozymandias"), b("Prometheus Unbound"), b("Ode to the West Wind")] },
    ],
  },
  {
    id: "romantic-landscape",
    name: "Romantic landscape painting",
    era: "romantic",
    thesis: "Landscape raised to the sublime: weather, light and vast nature charged with feeling.",
    makers: [
      { name: "J. M. W. Turner", works: [a("The Fighting Temeraire"), a("Rain, Steam and Speed"), a("Snow Storm: Hannibal and his Army Crossing the Alps")] },
      { name: "John Constable", works: [a("The Hay Wain"), a("Salisbury Cathedral from the Bishop's Grounds"), a("The Cornfield")] },
      { name: "John Martin", works: [a("The Great Day of His Wrath"), a("The Bard"), a("Pandemonium")] },
    ],
  },
  {
    id: "gothic",
    name: "Gothic fiction",
    era: "romantic",
    thesis: "Terror and the uncanny: ruined castles, monsters and secrets that the rational world cannot contain.",
    makers: [
      { name: "Ann Radcliffe", works: [b("The Mysteries of Udolpho"), b("The Italian"), b("The Romance of the Forest")] },
      { name: "Mary Shelley", works: [b("Frankenstein"), b("The Last Man"), b("Valperga")] },
      { name: "Bram Stoker", works: [b("Dracula"), b("The Jewel of Seven Stars"), b("The Lair of the White Worm")] },
    ],
  },
  {
    id: "prb",
    name: "Pre-Raphaelite Brotherhood",
    era: "victorian",
    thesis: "Back to before Raphael: bright colour, sharp detail from nature and moral or literary subjects.",
    makers: [
      { name: "John Everett Millais", works: [a("Ophelia"), a("The Blind Girl"), a("Christ in the House of His Parents")] },
      { name: "Dante Gabriel Rossetti", works: [a("Beata Beatrix"), a("The Girlhood of Mary Virgin"), a("Ecce Ancilla Domini!")] },
      { name: "William Holman Hunt", works: [a("The Light of the World"), a("The Scapegoat"), a("The Awakening Conscience")] },
    ],
  },
  {
    id: "victorian-realism",
    name: "Victorian realism",
    era: "victorian",
    thesis: "Ordinary lives in a changing society: class, money, industry and conscience, told at novel length.",
    makers: [
      { name: "Charles Dickens", works: [b("Oliver Twist"), b("Bleak House"), b("Great Expectations")] },
      { name: "George Eliot", works: [b("Middlemarch"), b("Silas Marner"), b("The Mill on the Floss")] },
      { name: "Thomas Hardy", works: [b("Tess of the d'Urbervilles"), b("Far from the Madding Crowd"), b("Jude the Obscure")] },
      { name: "Elizabeth Gaskell", works: [b("North and South"), b("Cranford"), b("Mary Barton")] },
    ],
  },
  {
    id: "aestheticism",
    name: "Aestheticism",
    era: "victorian",
    thesis: "Art for art's sake: beauty valued for itself, above any moral or useful purpose.",
    makers: [
      { name: "Oscar Wilde", works: [b("The Picture of Dorian Gray"), s("Salome"), s("The Importance of Being Earnest")] },
      { name: "Walter Pater", works: [b("Studies in the History of the Renaissance"), b("Marius the Epicurean"), b("Imaginary Portraits")] },
      { name: "Algernon Charles Swinburne", works: [b("Poems and Ballads"), b("Atalanta in Calydon"), b("Songs before Sunrise")] },
    ],
  },
  {
    id: "golden-age-crime",
    name: "Golden Age detective fiction",
    era: "early20",
    thesis: "The fair-play puzzle: a closed circle of suspects, clues laid out for the reader and a brilliant detective.",
    makers: [
      { name: "Agatha Christie", works: [b("The Murder of Roger Ackroyd"), b("Murder on the Orient Express"), b("And Then There Were None")] },
      { name: "Dorothy L. Sayers", works: [b("Whose Body?"), b("Strong Poison"), b("Gaudy Night")] },
      { name: "Margery Allingham", works: [b("The Crime at Black Dudley"), b("Police at the Funeral"), b("Sweet Danger")] },
    ],
  },
  {
    id: "modernism",
    name: "Modernism",
    era: "early20",
    thesis: "Breaking the old forms: fragments, stream of consciousness and myth to capture the modern mind.",
    makers: [
      { name: "Virginia Woolf", works: [b("Mrs Dalloway"), b("To the Lighthouse"), b("The Waves")] },
      { name: "T. S. Eliot", works: [b("The Waste Land"), s("Murder in the Cathedral"), b("Four Quartets")] },
      { name: "D. H. Lawrence", works: [b("Women in Love"), b("The Rainbow"), b("Lady Chatterley's Lover")] },
    ],
  },
  {
    id: "vorticism",
    name: "Vorticism",
    era: "early20",
    thesis: "Hard-edged machine energy: angular, abstract forms celebrating the dynamism of the modern city.",
    makers: [
      { name: "Wyndham Lewis", works: [b("Blast"), b("Tarr"), a("The Crowd")] },
      { name: "David Bomberg", works: [a("The Mud Bath"), a("In the Hold"), a("Vision of Ezekiel")] },
      { name: "Henri Gaudier-Brzeska", works: [a("Hieratic Head of Ezra Pound"), a("Red Stone Dancer"), a("Bird Swallowing a Fish")] },
    ],
  },
  {
    id: "bloomsbury",
    name: "Bloomsbury Group",
    era: "early20",
    thesis: "A circle of London friends who questioned Victorian conventions in art, writing and private life.",
    makers: [
      { name: "E. M. Forster", works: [b("Howards End"), b("A Passage to India"), b("A Room with a View")] },
      { name: "Vanessa Bell", works: [a("Studland Beach"), a("The Tub"), a("A Conversation")] },
      { name: "Duncan Grant", works: [a("Bathing"), a("The Queen of Sheba"), a("Lemon Gatherers")] },
      { name: "Lytton Strachey", works: [b("Eminent Victorians"), b("Queen Victoria"), b("Elizabeth and Essex")] },
    ],
  },
  {
    id: "english-musical-renaissance",
    name: "English musical renaissance",
    era: "early20",
    thesis: "A national voice in music, drawing on folk song, Tudor polyphony and the English landscape.",
    makers: [
      { name: "Edward Elgar", works: [m("Enigma Variations"), m("Cello Concerto"), m("The Dream of Gerontius")] },
      { name: "Ralph Vaughan Williams", works: [m("The Lark Ascending"), m("Fantasia on a Theme by Thomas Tallis"), m("A Sea Symphony")] },
      { name: "Gustav Holst", works: [m("The Planets"), m("St Paul's Suite"), m("Egdon Heath")] },
    ],
  },
  {
    id: "ealing",
    name: "Ealing comedies",
    era: "postwar",
    thesis: "Gentle anarchy from one London studio: small communities and eccentrics outwitting authority.",
    makers: [
      { name: "Alexander Mackendrick", works: [f("Whisky Galore!"), f("The Man in the White Suit"), f("The Ladykillers")] },
      { name: "Charles Crichton", works: [f("The Lavender Hill Mob"), f("Hue and Cry"), f("The Titfield Thunderbolt")] },
    ],
  },
  {
    id: "angry-young-men",
    name: "Angry Young Men",
    era: "postwar",
    thesis: "Working- and lower-middle-class anger at post-war Britain's class system and complacency.",
    makers: [
      { name: "John Osborne", works: [s("Look Back in Anger"), s("The Entertainer"), s("Inadmissible Evidence")] },
      { name: "Kingsley Amis", works: [b("Lucky Jim"), b("That Uncertain Feeling"), b("Take a Girl Like You")] },
      { name: "Alan Sillitoe", works: [b("Saturday Night and Sunday Morning"), b("The Loneliness of the Long Distance Runner"), b("Key to the Door")] },
      { name: "John Braine", works: [b("Room at the Top"), b("Life at the Top"), b("The Vodi")] },
    ],
  },
  {
    id: "pop-art",
    name: "British Pop Art",
    era: "postwar",
    thesis: "Mass culture as subject: advertising, pop music and consumer glamour brought into fine art.",
    makers: [
      { name: "Peter Blake", works: [a("On the Balcony"), a("Self-Portrait with Badges"), a("The First Real Target")] },
      { name: "David Hockney", works: [a("A Bigger Splash"), a("Mr and Mrs Clark and Percy"), a("We Two Boys Together Clinging")] },
      { name: "Richard Hamilton", works: [a("Just what is it that makes today's homes so different, so appealing?"), a("Swingeing London 67"), a("$he")] },
    ],
  },
  {
    id: "punk",
    name: "Punk",
    era: "late20",
    thesis: "Raw, fast and defiant: three chords and a do-it-yourself attitude against the music establishment.",
    makers: [
      { name: "Sex Pistols", works: [m("Pretty Vacant"), m("Anarchy in the U.K."), m("God Save the Queen")] },
      { name: "The Clash", works: [m("London Calling"), m("The Clash"), m("Sandinista!")] },
      { name: "Buzzcocks", works: [m("Another Music in a Different Kitchen"), m("Love Bites"), m("Ever Fallen in Love (With Someone You Shouldn't've)")] },
    ],
  },
  {
    id: "britpop",
    name: "Britpop",
    era: "late20",
    thesis: "Guitar bands reclaiming Britishness: melodic songs about everyday British life.",
    makers: [
      { name: "Oasis", works: [m("(What's the Story) Morning Glory?"), m("Definitely Maybe"), m("Be Here Now")] },
      { name: "Blur", works: [m("Parklife"), m("The Great Escape"), m("Modern Life Is Rubbish")] },
      { name: "Pulp", works: [m("Different Class"), m("His 'n' Hers"), m("This Is Hardcore")] },
    ],
  },
  {
    id: "yba",
    name: "Young British Artists",
    era: "late20",
    thesis: "Shock and spectacle: young artists turning everyday and confrontational materials into art.",
    makers: [
      { name: "Damien Hirst", works: [a("The Physical Impossibility of Death in the Mind of Someone Living"), a("For the Love of God"), a("Mother and Child (Divided)")] },
      { name: "Tracey Emin", works: [a("My Bed"), a("Monument Valley (Grand Scale)"), a("Why I Never Became a Dancer")] },
      { name: "Rachel Whiteread", works: [a("House"), a("Ghost"), a("Untitled (One Hundred Spaces)")] },
      { name: "Sarah Lucas", works: [a("Two Fried Eggs and a Kebab"), a("Au Naturel"), a("Self Portrait with Fried Eggs")] },
    ],
  },
];

/* --------------------------------------------------------------------------- patrons */

export interface Patron {
  name: string;
  address: string;
}

export const PATRONS: Patron[] = [
  { name: "Lady Constance Ashworth", address: "Ashworth Hall, Northamptonshire" },
  { name: "Colonel Hugh Pemberton", address: "The Admiralty Club, Pall Mall" },
  { name: "The Reverend Mr Septimus Ottery", address: "St Swithin's Vicarage, Hampshire" },
  { name: "Mrs Arabella Featherstonehaugh", address: "Belgrave Square, London" },
  { name: "Mr Cuthbert Lyle", address: "The Electric Palace, Hastings" },
  { name: "Miss Dorothea Quill", address: "The Ladies' Literary Circle, Bath" },
  { name: "Professor Aldous Finch", address: "Merton Street, Oxford" },
  { name: "Sir Percival Gage", address: "Gage Court, Shropshire" },
  { name: "Mrs Winifred Brackenbury", address: "The Grand Hotel, Scarborough" },
  { name: "Lord Ambrose Fitzwilliam", address: "Fitzwilliam House, Edinburgh" },
];
