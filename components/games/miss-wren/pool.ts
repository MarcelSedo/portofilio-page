// The pool of movements, makers and works that patrons' letters are drawn from.
// Every game picks a fresh random selection, so no two letters are the same.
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
const ar = (title: string): PoolWork => ({ title, kind: "architecture" });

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
      { name: "Aphra Behn", works: [s("The Rover"), s("The Feigned Courtesans"), s("The Lucky Chance")] },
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
      { name: "Pauline Boty", works: [a("The Only Blonde in the World"), a("Colour Her Gone"), a("It's a Man's World I")] },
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
      { name: "X-Ray Spex", works: [m("Oh Bondage Up Yours!"), m("The Day the World Turned Day-Glo"), m("Identity")] },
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
      { name: "Elastica", works: [m("Connection"), m("Line Up"), m("Waking Up")] },
    ],
  },
  {
    id: "girl-groups",
    name: "British girl groups",
    era: "late20",
    thesis: "Friendship set to a chorus: several voices sharing one song, and the friends often matter more than the boy.",
    makers: [
      { name: "Bananarama", works: [m("Venus"), m("Cruel Summer"), m("Robert De Niro's Waiting")] },
      { name: "Spice Girls", works: [m("Wannabe"), m("2 Become 1"), m("Viva Forever")] },
      { name: "All Saints", works: [m("Never Ever"), m("Pure Shores"), m("Black Coffee")] },
      { name: "Sugababes", works: [m("Overload"), m("Push the Button"), m("Round Round")] },
      { name: "Girls Aloud", works: [m("Sound of the Underground"), m("The Promise"), m("Biology")] },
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

  /* ---- added December 2026: more circles for maps and letters ---- */
  {
    id: "georgian-painting",
    name: "Georgian painting",
    era: "c18",
    thesis: "Grand-manner portraits, sporting pictures and moral satire for a newly rich, picture-buying nation.",
    makers: [
      { name: "Joshua Reynolds", works: [a("Mrs Siddons as the Tragic Muse"), a("The Age of Innocence"), a("Colonel Acland and Lord Sydney: The Archers")] },
      { name: "Thomas Gainsborough", works: [a("The Blue Boy"), a("Mr and Mrs Andrews"), a("The Morning Walk")] },
      { name: "George Stubbs", works: [a("Whistlejacket"), a("The Grosvenor Hunt"), a("Horse Attacked by a Lion")] },
      { name: "William Hogarth", works: [a("A Rake's Progress"), a("Marriage A-la-Mode"), a("Gin Lane")] },
      { name: "Angelica Kauffman", works: [a("Self-Portrait Hesitating between Music and Painting"), a("Cornelia, Mother of the Gracchi"), a("Colouring")] },
    ],
  },
  {
    id: "novel-of-manners",
    name: "The novel of manners",
    era: "romantic",
    thesis: "Courtship, money and social nuance in polite society, observed with irony by women novelists.",
    makers: [
      { name: "Jane Austen", works: [b("Pride and Prejudice"), b("Emma"), b("Persuasion")] },
      { name: "Frances Burney", works: [b("Evelina"), b("Cecilia"), b("Camilla")] },
      { name: "Maria Edgeworth", works: [b("Castle Rackrent"), b("Belinda"), b("The Absentee")] },
    ],
  },
  {
    id: "victorian-poetry",
    name: "Victorian poetry",
    era: "victorian",
    thesis: "Poetry for an anxious age: faith, doubt, love and progress, often spoken through a dramatic monologue.",
    makers: [
      { name: "Alfred, Lord Tennyson", works: [b("In Memoriam A.H.H."), b("The Lady of Shalott"), b("Ulysses")] },
      { name: "Robert Browning", works: [b("My Last Duchess"), b("Porphyria's Lover"), b("The Pied Piper of Hamelin")] },
      { name: "Elizabeth Barrett Browning", works: [b("Sonnets from the Portuguese"), b("Aurora Leigh"), b("The Cry of the Children")] },
      { name: "Christina Rossetti", works: [b("Goblin Market"), b("Remember"), b("In the Bleak Midwinter")] },
    ],
  },
  {
    id: "sensation-fiction",
    name: "Sensation fiction",
    era: "victorian",
    thesis: "Crime, bigamy and secrets behind respectable doors: the thrilling bestsellers of the 1860s.",
    makers: [
      { name: "Wilkie Collins", works: [b("The Woman in White"), b("The Moonstone"), b("Armadale")] },
      { name: "Mary Elizabeth Braddon", works: [b("Lady Audley's Secret"), b("Aurora Floyd"), b("John Marchmont's Legacy")] },
      { name: "Ellen Wood", works: [b("East Lynne"), b("The Channings"), b("Mrs Halliburton's Troubles")] },
    ],
  },
  {
    id: "victorian-adventure",
    name: "Late-Victorian adventure and scientific romance",
    era: "victorian",
    thesis: "Adventure for a mass reading public: lost worlds, buried treasure, split selves and visitors from the future.",
    makers: [
      { name: "Robert Louis Stevenson", works: [b("Treasure Island"), b("Strange Case of Dr Jekyll and Mr Hyde"), b("Kidnapped")] },
      { name: "H. Rider Haggard", works: [b("King Solomon's Mines"), b("She"), b("Allan Quatermain")] },
      { name: "Arthur Conan Doyle", works: [b("A Study in Scarlet"), b("The Sign of the Four"), b("The Lost World")] },
      { name: "H. G. Wells", works: [b("The Time Machine"), b("The War of the Worlds"), b("The Invisible Man")] },
    ],
  },
  {
    id: "victorian-theatre",
    name: "Victorian popular theatre",
    era: "victorian",
    thesis: "Melodrama, comic opera and the well-made play for a growing, respectable theatre-going public.",
    makers: [
      { name: "Gilbert and Sullivan", works: [s("The Mikado"), s("The Pirates of Penzance"), s("H.M.S. Pinafore")] },
      { name: "Arthur Wing Pinero", works: [s("The Second Mrs Tanqueray"), s("Trelawny of the 'Wells'"), s("The Magistrate")] },
      { name: "Dion Boucicault", works: [s("London Assurance"), s("The Colleen Bawn"), s("The Shaughraun")] },
      { name: "Tom Taylor", works: [s("Our American Cousin"), s("The Ticket-of-Leave Man"), s("Still Waters Run Deep")] },
    ],
  },
  {
    id: "camden-town",
    name: "Camden Town Group",
    era: "early20",
    thesis: "Ordinary London life painted plainly: bedsits, music halls and cheap cafés in thick, broken colour.",
    makers: [
      { name: "Walter Sickert", works: [a("Ennui"), a("La Hollandaise"), a("The Camden Town Murder")] },
      { name: "Harold Gilman", works: [a("Mrs Mounter at the Breakfast Table"), a("The Eating House"), a("Leeds Market")] },
      { name: "Spencer Gore", works: [a("The Cinder Path"), a("The Gas Cooker"), a("Letchworth, the Station")] },
      { name: "Charles Ginner", works: [a("Piccadilly Circus"), a("The Café Royal"), a("Victoria Embankment Gardens")] },
    ],
  },
  {
    id: "war-poets",
    name: "War poets",
    era: "early20",
    thesis: "Poetry from the trenches of 1914–18: patriotism giving way to bitter, close-up witness.",
    makers: [
      { name: "Wilfred Owen", works: [b("Dulce et Decorum Est"), b("Anthem for Doomed Youth"), b("Strange Meeting")] },
      { name: "Siegfried Sassoon", works: [b("Suicide in the Trenches"), b("Everyone Sang"), b("The General")] },
      { name: "Rupert Brooke", works: [b("The Soldier"), b("The Dead"), b("Peace")] },
      { name: "Isaac Rosenberg", works: [b("Break of Day in the Trenches"), b("Dead Man's Dump"), b("Returning, We Hear the Larks")] },
    ],
  },
  {
    id: "inklings",
    name: "The Inklings",
    era: "early20",
    thesis: "Oxford friends who read their work aloud to each other and remade myth and faith as fantasy.",
    makers: [
      { name: "J. R. R. Tolkien", works: [b("The Hobbit"), b("The Lord of the Rings"), b("The Silmarillion")] },
      { name: "C. S. Lewis", works: [b("The Lion, the Witch and the Wardrobe"), b("Out of the Silent Planet"), b("The Screwtape Letters")] },
      { name: "Charles Williams", works: [b("War in Heaven"), b("Descent into Hell"), b("All Hallows' Eve")] },
    ],
  },
  {
    id: "neo-romanticism",
    name: "Neo-Romanticism",
    era: "early20",
    thesis: "A visionary, brooding feeling for the English landscape, sharpened by two world wars.",
    makers: [
      { name: "Paul Nash", works: [a("Totes Meer"), a("We Are Making a New World"), a("The Menin Road")] },
      { name: "John Piper", works: [a("Seaton Delaval"), a("St Mary le Port, Bristol"), a("Somerset Place, Bath")] },
      { name: "Graham Sutherland", works: [a("Entrance to a Lane"), a("Red Landscape"), a("Christ in Glory in the Tetramorph")] },
    ],
  },
  {
    id: "forties-cinema",
    name: "British cinema of the 1940s",
    era: "postwar",
    thesis: "Wartime and post-war films of real ambition: Technicolor fantasy, quiet heartbreak and shadowy thrillers.",
    makers: [
      { name: "Powell and Pressburger", works: [f("A Matter of Life and Death"), f("Black Narcissus"), f("The Red Shoes")] },
      { name: "David Lean", works: [f("Brief Encounter"), f("In Which We Serve"), f("This Happy Breed")] },
      { name: "Carol Reed", works: [f("The Third Man"), f("Odd Man Out"), f("The Fallen Idol")] },
    ],
  },
  {
    id: "hammer",
    name: "Hammer horror",
    era: "postwar",
    thesis: "Gothic monsters reborn in blood-red colour by a small studio with a large appetite.",
    makers: [
      { name: "Terence Fisher", works: [f("The Curse of Frankenstein"), f("The Mummy"), f("The Devil Rides Out")] },
      { name: "Roy Ward Baker", works: [f("Quatermass and the Pit"), f("The Vampire Lovers"), f("Scars of Dracula")] },
      { name: "Val Guest", works: [f("The Quatermass Xperiment"), f("Quatermass 2"), f("The Abominable Snowman")] },
    ],
  },
  {
    id: "new-wave-film",
    name: "British New Wave cinema",
    era: "postwar",
    thesis: "Working-class lives told without varnish, filmed on location in the industrial towns.",
    makers: [
      { name: "Lindsay Anderson", works: [f("This Sporting Life"), f("if...."), f("O Lucky Man!")] },
      { name: "John Schlesinger", works: [f("A Kind of Loving"), f("Billy Liar"), f("Darling")] },
      { name: "Ken Loach", works: [f("Poor Cow"), f("Kes"), f("Cathy Come Home")] },
    ],
  },
  {
    id: "st-ives",
    name: "St Ives School",
    era: "postwar",
    thesis: "Abstraction rooted in the Cornish coast: sea, rock and light reduced to shape, colour and carved form.",
    makers: [
      { name: "Barbara Hepworth", works: [a("Single Form"), a("Pelagos"), a("Wave")] },
      { name: "Patrick Heron", works: [a("Azalea Garden: May 1956"), a("Christmas Eve 1951"), a("Horizontal Stripe Painting")] },
      { name: "Peter Lanyon", works: [a("Porthleven"), a("Thermal"), a("Lost Mine")] },
      { name: "Terry Frost", works: [a("Walk Along the Quay"), a("Green, Black and White Movement"), a("Blue Movement")] },
    ],
  },
  {
    id: "post-war-theatre",
    name: "Post-war British theatre",
    era: "postwar",
    thesis: "New British drama: menace, wit and politics found in an ordinary room.",
    makers: [
      { name: "Harold Pinter", works: [s("The Birthday Party"), s("The Caretaker"), s("The Homecoming")] },
      { name: "Tom Stoppard", works: [s("Rosencrantz and Guildenstern Are Dead"), s("Arcadia"), s("The Real Thing")] },
      { name: "Joe Orton", works: [s("Entertaining Mr Sloane"), s("Loot"), s("What the Butler Saw")] },
      { name: "Caryl Churchill", works: [s("Top Girls"), s("Cloud Nine"), s("Serious Money")] },
    ],
  },
  {
    id: "british-invasion",
    name: "The British Invasion",
    era: "postwar",
    thesis: "Guitar groups from Liverpool and London who carried British pop to the rest of the world in the 1960s.",
    makers: [
      { name: "The Beatles", works: [m("She Loves You"), m("A Hard Day's Night"), m("Strawberry Fields Forever")] },
      { name: "The Rolling Stones", works: [m("(I Can't Get No) Satisfaction"), m("Paint It Black"), m("Jumpin' Jack Flash")] },
      { name: "The Kinks", works: [m("You Really Got Me"), m("Waterloo Sunset"), m("Sunny Afternoon")] },
      { name: "The Who", works: [m("My Generation"), m("Substitute"), m("Pinball Wizard")] },
      { name: "Dusty Springfield", works: [m("I Only Want to Be with You"), m("You Don't Have to Say You Love Me"), m("Wishin' and Hopin'")] },
    ],
  },
  {
    id: "glam",
    name: "Glam rock",
    era: "late20",
    thesis: "Glitter, androgyny and stage personas: early-1970s rock as dressing up and stomping fun.",
    makers: [
      { name: "David Bowie", works: [m("Starman"), m("The Jean Genie"), m("Rebel Rebel")] },
      { name: "T. Rex", works: [m("Get It On"), m("Hot Love"), m("20th Century Boy")] },
      { name: "Roxy Music", works: [m("Virginia Plain"), m("Love Is the Drug"), m("Street Life")] },
      { name: "Slade", works: [m("Cum On Feel the Noize"), m("Merry Xmas Everybody"), m("Mama Weer All Crazee Now")] },
    ],
  },
  /* ---------------------------------------------------------------- architecture */
  {
    id: "english-baroque",
    name: "English Baroque",
    era: "c18",
    thesis: "After the Great Fire, domes, giant columns and drama in stone: classical rules bent for grandeur.",
    makers: [
      { name: "Christopher Wren", works: [ar("St Paul's Cathedral"), ar("The Royal Hospital Chelsea"), ar("The Sheldonian Theatre"), ar("The Royal Observatory, Greenwich")] },
      { name: "John Vanbrugh", works: [ar("Blenheim Palace"), ar("Castle Howard")] },
      { name: "James Gibbs", works: [ar("The Radcliffe Camera"), ar("St Martin-in-the-Fields")] },
    ],
  },
  {
    id: "gothic-revival",
    name: "Gothic Revival",
    era: "victorian",
    thesis: "Pointed arches and spires brought back as the true national style: Christian, medieval and very Victorian.",
    makers: [
      { name: "Augustus Pugin", works: [ar("Big Ben (the Elizabeth Tower)"), ar("St Giles' Catholic Church, Cheadle")] },
      { name: "Charles Barry", works: [ar("The Palace of Westminster"), ar("Highclere Castle")] },
      { name: "George Gilbert Scott", works: [ar("The Midland Grand Hotel, St Pancras"), ar("The Albert Memorial")] },
      { name: "Alfred Waterhouse", works: [ar("The Natural History Museum"), ar("Manchester Town Hall")] },
    ],
  },
  {
    id: "iron-and-glass",
    name: "Victorian iron and glass",
    era: "victorian",
    thesis: "Engineers built with cast iron and sheet glass: greenhouses, stations and bridges at a scale never seen.",
    makers: [
      { name: "Isambard Kingdom Brunel", works: [ar("Clifton Suspension Bridge"), ar("Paddington Station")] },
      { name: "Joseph Paxton", works: [ar("The Crystal Palace"), ar("The Great Conservatory, Chatsworth")] },
      { name: "Decimus Burton", works: [ar("The Palm House, Kew"), ar("Wellington Arch")] },
    ],
  },
  {
    id: "arts-and-crafts-architecture",
    name: "Arts and Crafts houses",
    era: "early20",
    thesis: "Honest materials, local building traditions and handmade detail, against the machine-made Victorian villa.",
    makers: [
      { name: "Philip Webb", works: [ar("Red House, Bexleyheath"), ar("Standen")] },
      { name: "Charles Rennie Mackintosh", works: [ar("The Glasgow School of Art"), ar("The Hill House, Helensburgh")] },
      { name: "Edwin Lutyens", works: [ar("Munstead Wood"), ar("Castle Drogo")] },
    ],
  },
  {
    id: "interwar-modernism",
    name: "Modern Movement in Britain",
    era: "early20",
    thesis: "White walls, flat roofs and concrete: European modernism arriving in 1930s Britain, often with émigré architects.",
    makers: [
      { name: "Berthold Lubetkin", works: [ar("Highpoint I"), ar("The Penguin Pool, London Zoo")] },
      { name: "Charles Holden", works: [ar("Senate House, University of London"), ar("Arnos Grove Underground station")] },
      { name: "Wells Coates", works: [ar("The Isokon Building")] },
      { name: "Erich Mendelsohn and Serge Chermayeff", works: [ar("The De La Warr Pavilion")] },
    ],
  },
  {
    id: "brutalism",
    name: "Brutalism",
    era: "postwar",
    thesis: "Raw concrete and bold masses for the welfare state: housing, theatres and colleges as monuments.",
    makers: [
      { name: "Ernő Goldfinger", works: [ar("Trellick Tower"), ar("Balfron Tower")] },
      { name: "Denys Lasdun", works: [ar("The National Theatre"), ar("The Royal College of Physicians")] },
      { name: "Chamberlin, Powell and Bon", works: [ar("The Barbican Estate"), ar("The Golden Lane Estate")] },
      { name: "Jack Lynn and Ivor Smith", works: [ar("Park Hill, Sheffield")] },
      { name: "Alison and Peter Smithson", works: [ar("Robin Hood Gardens"), ar("The Economist Building")] },
    ],
  },
  {
    id: "high-tech",
    name: "High-tech architecture",
    era: "late20",
    thesis: "Structure and services on show: steel, glass and engineering turned into the building's ornament.",
    makers: [
      { name: "Norman Foster", works: [ar("30 St Mary Axe (the Gherkin)"), ar("The Millennium Bridge"), ar("Wembley Stadium")] },
      { name: "Richard Rogers", works: [ar("The Lloyd's Building"), ar("The Millennium Dome")] },
      { name: "Nicholas Grimshaw", works: [ar("The Eden Project"), ar("Waterloo International")] },
    ],
  },
];
