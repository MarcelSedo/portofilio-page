"""Pick the second batch of cards from wikidata-new.txt (fetch.py) by hand-written rules and lists.

Writes tools/britain-data/wikidata-rows-2.txt in the same format as wikidata-rows.txt
(kind|qid|year|title|creator|fame) and tools/britain-data/film-genres-2.json for the film pictures.
fame for the new rows = number of Wikipedia editions, capped at 65 (old rows keep their rank).
"""
import json, re
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
rows = [l.split("|") for l in (HERE / "wikidata-new.txt").read_text(encoding="utf-8").splitlines() if l]
existing = set(re.findall(r'^\s*\["[^"]+", "((?:[^"\\]|\\.)*)", -?\d+, "(?:[^"\\]|\\.)*", "(\w+)"',
                          (ROOT / "content/games/britain.ts").read_text(encoding="utf-8"), re.M))
existing = {(k, t) for t, k in existing}

fame = lambda sl: min(65, int(sl))

# ============================================================== stage: the plays, with two fixes
STAGE_DROP = {"Marat/Sade", "Manfred"}
STAGE_FIX = {"Pericles, Prince of Tyre": "William Shakespeare", "Edward III": "William Shakespeare"}

# ============================================================== art
ART_DROP = {"Candaules, King of Lydia, Shews his Wife by Stealth to Gyges, One of his Ministers, as She Goes to Bed"}

# ============================================================== books
BOOK_DROP = {
    "The Communist Manifesto", "Encyclopædia Britannica", "Gray's Anatomy", "The German Ideology", "Anti-Dühring",
    "The origin of the family, private property and the state", "Socialism: Utopian and Scientific", "Dialectics of Nature",
    "Ludwig Feuerbach and the End of Classical German Philosophy", "The Condition of the Working Class in England in 1844",
    "Fantastic Beasts and Where to Find Them", "The Tales of Beedle the Bard", "Quidditch Through the Ages", "Harry Potter prequel",
    "The Two Towers", "The Return of the King", "The Adventures of Tom Bombadil", "Unfinished Tales", "Ainulindalë", "Roverandom",
    "The Father Christmas Letters", "Bilbo's Last Song", "The Book of Lost Tales", "The Letters of J. R. R. Tolkien",
    "Beren and Lúthien", "The Fall of Gondolin", "Wikinomics", "Rama II", "The Garden of Rama", "Daisy Miller", "The Aspern Papers",
    "The Book of the Law", "Book of Shadows", "Anderson's Constitutions", "Great Bible", "IQ and the Wealth of Nations",
    "The Holy Blood and the Holy Grail", "The Californian Ideology", "Auto-da-Fé", "The Civilizing Process", "Little Brother",
    "The Headless Horseman", "The Imperial Gazetteer of India", "Sir Gawain and the Green Knight", "Pearl", "Piers Plowman",
    "Troilus and Criseyde", "Cyclopaedia, or an Universal Dictionary of Arts and Sciences", "Method of Fluxions", "De Cive",
    "Opticks, or a Treatise of the Reflections, Refractions, Inflections and Colours of Light", "Fifty Shades Darker", "Fifty Shades Freed",
    "The Floating Admiral", "Teleny, or The Reverse of the Medal", "Mao: The Unknown Story", "Philosophical Essays Concerning Human Understanding",
    "The Variation of Animals and Plants under Domestication", "Fertilisation of Orchids", "Vestiges of the Natural History of Creation",
    "Black Holes and Baby Universes and Other Essays", "George's Secret Key to the Universe", "A Devil's Chaplain", "The Greatest Show on Earth: The Evidence for Evolution",
    "Unweaving the Rainbow", "River Out of Eden", "Climbing Mount Improbable", "The Ancestor's Tale", "The Extended Phenotype",
    "The Universe in a Nutshell", "A Briefer History of Time", "The Grand Design", "Bullshit Jobs: A Theory", "The Two Cultures",
    "The Expression of the Emotions in Man and Animals", "Principles of Geology", "The Malay Archipelago", "Vita Merlini",
    "Tunnels", "Killing Floor", "Child 44", "While the Light Lasts and Other Stories", "Problem at Pollensa Bay and Other Stories",
    "Miss Marple's Final Cases and Two Other Stories", "Three Blind Mice and Other Stories", "Double Sin and Other Stories",
    "The Witness for the Prosecution and Other Stories", "The Regatta Mystery", "The Listerdale Mystery", "The Hound of Death",
    "A Daughter's a Daughter", "Absent in the Spring", "Poirot's Early Cases", "Wild Swans", "Small Is Beautiful",
    "Some Thoughts Concerning Education", "A Letter Concerning Toleration", "Dialogues Concerning Natural Religion",
    "The Constitution of Liberty", "Daemonologie", "The Light of Asia", "His Last Bow|Q2573817", "Lassie Come-Home",
    "Sonnet 1", "Sonnet 17", "Sonnet 12", "Sonnet 9", "Sonnet 11", "Sonnet 15", "Sonnet 16", "Sonnet 13", "Sonnet 6", "Sonnet 10",
    "Sonnet 7", "Sonnet 66", "Sonnet 20", "Sonnet 14", "Rights of Man", "The Nigger of the 'Narcissus'", "Invictus", "The Dead",
    "God Is Not Great", "Why I Am Not a Christian", "A Mathematician's Apology", "Utilitarianism", "Mere Christianity", "A Study of History",
    "A History of the English-Speaking Peoples", "The God Delusion", "Vathek", "Lady Susan",
}
BOOK_FIX_YEAR = {"Philosophiæ Naturalis Principia Mathematica": 1687, "Me Before You": 2012, "The Final Problem": 1893,
                 "The Adventure of the Speckled Band": 1892, "A Scandal in Bohemia": 1891, "Fantastic Mr Fox": 1970,
                 "The Screwtape Letters": 1942, "The Rape of the Lock": 1712, "Elegy Written in a Country Churchyard": 1751,
                 "Ode on a Grecian Urn": 1820, "Ode to a Nightingale": 1819, "Mazeppa": 1819, "The Coral Island": 1857,
                 "Jonathan Strange & Mr Norrell": 2004, "Farmer Giles of Ham": 1949, "De Profundis": 1905,
                 "The Ballad of Reading Gaol": 1898, "Barnaby Rudge": 1841, "A Clergyman's Daughter": 1935, "Maurice": 1971,
                 "Sonnet 130": 1609, "Sonnet 29": 1609, "The Adventure of the Noble Bachelor": 1892, "The Boscombe Valley Mystery": 1891,
                 "The Phoenix and the Turtle": 1601, "Tales from Shakspeare": 1807}
BOOK_FIX_CREATOR = {"The Gruffalo": "Julia Donaldson", "The Cuckoo's Calling": "J. K. Rowling (as Robert Galbraith)",
                    "Tales from Shakspeare": "Charles and Mary Lamb", "The Man in the Moone": "Francis Godwin",
                    "The Blazing World": "Margaret Cavendish"}
BOOK_RENAME = {"Tales from Shakspeare": "Tales from Shakespeare", "Hard Times: For These Times": "Hard Times",
               "The Water-Babies, A Fairy Tale for a Land Baby": "The Water-Babies",
               "Philosophiæ Naturalis Principia Mathematica": "Principia Mathematica"}
# so one author does not flood the deck
BOOK_CAP = {"Agatha Christie": 14, "Arthur Conan Doyle": 10, "Terry Pratchett": 8, "Ian Fleming": 6, "Richard Dawkins": 2,
            "J. R. R. Tolkien": 3, "J. K. Rowling": 5, "Arthur C. Clarke": 4, "William Shakespeare": 4, "Charles Darwin": 1,
            "Stephen Hawking": 0, "Bertrand Russell": 2, "John Stuart Mill": 3, "Charles Dickens": 12, "Neil Gaiman": 4}

# ============================================================== music
# artists whose own name may stand as the creator; anything else must be in MUSIC_FIX
ARTISTS = {
    "The Beatles", "Pink Floyd", "Queen", "Led Zeppelin", "Black Sabbath", "Iron Maiden", "Deep Purple", "Judas Priest", "David Bowie",
    "Elton John", "The Who", "The Clash", "Sex Pistols", "Genesis", "Yes", "King Crimson", "Jethro Tull", "Depeche Mode", "Coldplay",
    "Oasis", "Blur", "Pulp", "Arctic Monkeys", "The Smiths", "The Cure", "Kate Bush", "Adele", "Amy Winehouse", "Ed Sheeran",
    "Harry Styles", "One Direction", "Spice Girls", "Paul McCartney", "Wings", "John Lennon", "George Harrison", "Ringo Starr",
    "Mike Oldfield", "Dire Straits", "Mark Knopfler", "Eric Clapton", "Cream", "The Kinks", "The Police", "Sting", "Phil Collins",
    "Peter Gabriel", "Gorillaz", "The Prodigy", "Massive Attack", "Portishead", "Radiohead", "Muse", "The Verve", "The Stone Roses",
    "Joy Division", "New Order", "Pet Shop Boys", "Eurythmics", "Duran Duran", "Tears for Fears", "Brian Eno", "Roxy Music",
    "Motörhead", "Def Leppard", "Emerson, Lake & Palmer", "Electric Light Orchestra", "The Moody Blues", "Procol Harum",
    "Nick Drake", "Syd Barrett", "Small Faces", "T. Rex", "Slade", "Fleetwood Mac", "Bee Gees", "Rod Stewart", "Van Morrison",
    "George Michael", "Dido", "Robbie Williams", "Take That", "Lily Allen", "Sam Smith", "Florence + the Machine", "Franz Ferdinand",
    "Kaiser Chiefs", "Bloc Party", "The Libertines", "Kasabian", "Manic Street Preachers", "Suede", "Placebo", "Primal Scream",
    "Belle and Sebastian", "PJ Harvey", "Aphex Twin", "The xx", "Snow Patrol", "Keane", "Bring Me the Horizon", "Morrissey",
    "Siouxsie and the Banshees", "Bauhaus", "Talk Talk", "Marillion", "Camel", "Caravan", "Supertramp", "Whitesnake", "Rainbow",
    "Uriah Heep", "Venom", "Saxon", "Napalm Death", "Cradle of Filth", "Ozzy Osbourne", "Bruce Dickinson", "Roger Waters",
    "David Gilmour", "Richard Wright", "Freddie Mercury", "Brian May", "Robert Plant", "The Alan Parsons Project", "10cc",
    "Status Quo", "Dead or Alive", "Cutting Crew", "The Human League", "Frankie Goes to Hollywood", "Bonnie Tyler", "Petula Clark",
    "Sandie Shaw", "Cliff Richard", "Lulu", "Vera Lynn", "Monty Python", "The Pogues", "Gerry Rafferty", "Right Said Fred",
    "Bucks Fizz", "Mungo Jerry", "The Buggles", "Mika", "Leona Lewis", "Lewis Capaldi", "Rita Ora", "Little Mix", "Clean Bandit",
    "Jessie J", "James Blunt", "Amy Macdonald", "Duffy", "Kate Nash", "Birdy", "Girls Aloud", "Sugababes", "Seal", "Sade",
    "Chris Rea", "Gary Moore", "Thom Yorke", "Elvis Costello", "The Jam", "Wishbone Ash", "Gentle Giant", "Nazareth",
    "Porcupine Tree", "Anathema", "Paradise Lost", "Carcass", "DragonForce", "Bullet for My Valentine", "Bastille", "Passenger",
    "Tom Odell", "Anne-Marie", "Glass Animals", "The Kooks", "Melanie C", "Annie Lennox", "Enya", "Susan Boyle", "Katie Melua",
    "The Last Shadow Puppets", "Noel Gallagher's High Flying Birds", "Robert Wyatt", "Fripp & Eno", "Blind Faith", "John Mayall",
    "The Jeff Beck Group", "The Yardbirds", "Bad Company", "Asia", "UFO", "Jamiroquai", "Westlife", "Marina Diamandis",
    "M.I.A.", "Joe McElderry", "Sam Ryder", "Katrina and the Waves", "Olly Alexander", "Wet Wet Wet",
}
# songs and albums credited on Wikidata to a member, writer or producer: (title) -> (creator, year or None)
MUSIC_FIX = {
    "Killer Queen": "Queen", "Eleanor Rigby": "The Beatles", "Lucy in the Sky with Diamonds": "The Beatles",
    "I Want to Hold Your Hand": "The Beatles", "Penny Lane": "The Beatles", "Black Dog": "Led Zeppelin", "Immigrant Song": "Led Zeppelin",
    "Good Times Bad Times": "Led Zeppelin", "Angie": "The Rolling Stones", "Gimme Shelter": "The Rolling Stones", "Wild Horses": "The Rolling Stones",
    "Jumpin' Jack Flash": "The Rolling Stones", "Ruby Tuesday": "The Rolling Stones", "Honky Tonk Women": "The Rolling Stones",
    "You Can't Always Get What You Want": "The Rolling Stones", "Let's Spend the Night Together": "The Rolling Stones",
    "Skyfall": "Adele", "Rolling in the Deep": "Adele", "Someone Like You": "Adele", "Set Fire to the Rain": "Adele", "Chasing Pavements": "Adele",
    "Behind Blue Eyes": "The Who", "Everybody Wants to Rule the World": "Tears for Fears", "God Save the Queen": "Sex Pistols",
    "Echoes": "Pink Floyd", "Welcome to the Machine": "Pink Floyd", "Brain Damage": "Pink Floyd", "Breathe": "Pink Floyd",
    "The Great Gig in the Sky": "Pink Floyd", "Do They Know It's Christmas?": "Band Aid", "Blue Monday": "New Order",
    "Just Can't Get Enough": "Depeche Mode", "Everything Counts": "Depeche Mode", "People Are People": "Depeche Mode",
    "Roxanne": "The Police", "Supermassive Black Hole": "Muse", "Time Is Running Out": "Muse", "Starlight": "Muse",
    "Hallowed Be Thy Name": "Iron Maiden", "War Pigs": "Black Sabbath", "Here Comes the Sun": "The Beatles", "Do I Wanna Know?": "Arctic Monkeys",
    "Telstar": "The Tornados", "Apache": "The Shadows", "Delilah": "Tom Jones", "Merry Xmas Everybody": "Slade",
    "Never Gonna Give You Up": "Rick Astley", "Amazing Grace": "John Newton", "Greensleeves": "traditional", "Scarborough Fair": "traditional",
    "We Wish You a Merry Christmas": "traditional", "God Rest You Merry Gentlemen": "traditional", "The First Noel": "traditional",
    "London Bridge Is Falling Down": "traditional", "Deck the Halls": "traditional (Welsh)", "Good King Wenceslas": "John Mason Neale",
    "Danny Boy": "Frederic Weatherly", "Colonel Bogey March": "Kenneth J. Alford", "Israel in Egypt": "George Frideric Handel",
    "Judas Maccabaeus": "George Frideric Handel", "Dixit Dominus": "George Frideric Handel", "We'll Meet Again": "Vera Lynn",
    "Here Comes the Rain Again": "Eurythmics", "Love Will Tear Us Apart": "Joy Division", "Within You Without You": "The Beatles",
    "A Day in the Life": "The Beatles", "Strawberry Fields Forever": "The Beatles", "Come Together": "The Beatles",
    "All You Need Is Love": "The Beatles", "Norwegian Wood": "The Beatles", "In My Life": "The Beatles", "Blackbird": "The Beatles",
    "Across the Universe": "The Beatles", "Ticket to Ride": "The Beatles", "Get Back": "The Beatles", "Hello, Goodbye": "The Beatles",
    "Can't Buy Me Love": "The Beatles", "She Loves You": "The Beatles", "With a Little Help from My Friends": "The Beatles",
    "I Am the Walrus": "The Beatles", "Tomorrow Never Knows": "The Beatles", "Helter Skelter": "The Beatles", "Michelle": "The Beatles",
    "Comfortably Numb": "Pink Floyd", "Money for Nothing": "Dire Straits", "Sultans of Swing": "Dire Straits",
    "Baba O'Riley": "The Who", "Pinball Wizard": "The Who", "Life on Mars?": "David Bowie", "Starman": "David Bowie", "Heroes": "David Bowie",
    "Ashes to Ashes": "David Bowie", "Rebel Rebel": "David Bowie", "Changes": "David Bowie", "You Really Got Me": "The Kinks",
    "Sunny Afternoon": "The Kinks", "Lola": "The Kinks", "How Soon Is Now?": "The Smiths", "Just Like Heaven": "The Cure",
    "Friday I'm in Love": "The Cure", "Mad World": "Tears for Fears", "Bitter Sweet Symphony": "The Verve", "Song 2": "Blur",
    "Feel Good Inc.": "Gorillaz", "Clint Eastwood": "Gorillaz", "Teardrop": "Massive Attack", "Firestarter": "The Prodigy",
    "Wonderful Tonight": "Eric Clapton", "Tears in Heaven": "Eric Clapton", "Careless Whisper": "George Michael",
    "Wake Me Up Before You Go-Go": "Wham!", "In the Air Tonight": "Phil Collins", "Sledgehammer": "Peter Gabriel",
    "Running Up That Hill": "Kate Bush", "Wuthering Heights": "Kate Bush", "Rocket Man": "Elton John", "Tiny Dancer": "Elton John",
    "I'm Still Standing": "Elton John", "Your Song": "Elton John", "Crocodile Rock": "Elton John", "Nights in White Satin": "The Moody Blues",
    "Video Killed the Radio Star": "The Buggles", "West End Girls": "Pet Shop Boys", "It's a Sin": "Pet Shop Boys",
    "Relax": "Frankie Goes to Hollywood", "Don't You Want Me": "The Human League", "Back for Good": "Take That", "Angels": "Robbie Williams",
    "Wannabe": "Spice Girls", "Don't Look Back in Anger": "Oasis", "Live Forever": "Oasis", "Supersonic": "Oasis",
    "Yellow": "Coldplay", "Clocks": "Coldplay", "Fix You": "Coldplay", "The Scientist": "Coldplay", "Rehab": "Amy Winehouse",
    "Hello": "Adele", "Someone You Loved": "Lewis Capaldi", "Thinking Out Loud": "Ed Sheeran", "Perfect": "Ed Sheeran",
    "As It Was": "Harry Styles", "What Makes You Beautiful": "One Direction", "Bohemian Rhapsody": "Queen",
    "Don't Stop Me Now": "Queen", "Somebody to Love": "Queen", "Crazy Little Thing Called Love": "Queen", "Fat Bottomed Girls": "Queen",
    "I Want It All": "Queen", "Love of My Life": "Queen", "The Show Must Go On": "Queen", "Iron Man": "Black Sabbath",
    "The Trooper": "Iron Maiden", "Run to the Hills": "Iron Maiden", "Smoke on the Water": "Deep Purple", "Child in Time": "Deep Purple",
    "Highway Star": "Deep Purple", "Ace of Spades": "Motörhead", "Breaking the Law": "Judas Priest", "Message in a Bottle": "The Police",
    "Englishman in New York": "Sting", "Shape of My Heart": "Sting", "Fairytale of New York": "The Pogues", "Baker Street": "Gerry Rafferty",
    "Always Look on the Bright Side of Life": "Monty Python", "Downtown": "Petula Clark", "Puppet on a String": "Sandie Shaw",
    "Congratulations": "Cliff Richard", "In the Summertime": "Mungo Jerry", "I'm Not in Love": "10cc", "Blue Monday": "New Order",
    "Holding Out for a Hero": "Bonnie Tyler", "(I Just) Died in Your Arms": "Cutting Crew", "You Spin Me Round (Like a Record)": "Dead or Alive",
    "Sweet Dreams (Are Made of This)": "Eurythmics", "Making Your Mind Up": "Bucks Fizz", "Love Shine a Light": "Katrina and the Waves",
    "Imagine": "John Lennon", "Woman": "John Lennon", "Jealous Guy": "John Lennon", "Instant Karma! (We All Shine On)": "John Lennon",
    "My Sweet Lord": "George Harrison", "One Vision": "Queen", "Rockabye": "Clean Bandit", "See Emily Play": "Pink Floyd", "Maybe I'm Amazed": "Paul McCartney", "Space Oddity": "David Bowie",
}
MUSIC_DROP_WORDS = ["greatest", "hits", "live", "best of", "anthology", "collection", "singles", "remaster", "boxed", "bbc", "beeb",
                    "essential", "deep cuts", "platinum", "classic queen", "queen forever", "ultimate", "absolute", "echoes: the",
                    "relics", "a nice pair", "shine on", "pulse", "delicate sound", "is there anybody", "mothership", "love songs",
                    "1962", "1967–", "past masters", "beatles again", "meet the beatles", "yesterday and today", "beatles vi",
                    "something new", "second album", "early beatles", "introducing", "story", "hollywood bowl", "soundtrack",
                    "motion picture", "wembley", "montreal", "on fire", "made in japan", "mixes", "songtrack", "naked", "works",
                    "made in europe", "concert", "alchemy", "on the night", "stage", "here and there", "seconds out", "bursting out",
                    "yessongs", "unleashed", "killers", "at last", "no sleep", "wings over", "complete", "12\"", "shaved fish",
                    "the crown jewels", "artist collection", "kylie", "rock 'n' roll", "keys to ascension", "metal works", "metalogy",
                    "the solo collection", "at the rainbow", "in the flesh", "the wall –", "gemini suite", "on parole", "christmas album",
                    "tribute", "speak of the devil", "a real", "death on the road", "en vivo", "en directo", "ed hunter", "edward the great",
                    "somewhere back", "best song ever", "the dio years", "under cover", "familiar to millions", "live peace", "unplugged"]
MUSIC_FIX_YEAR = {"Amazing Grace": 1779}
MUSIC_RENAME = {"Animals (Pink Floyd album)": "Animals"}
MUSIC_DROP = {"Free as a Bird", "Party in the U.S.A.", "Give Me All Your Luvin'", "You Raise Me Up", "We Wish You a Merry Christmas", "Love", "1", "The Imperial March", "Soon May the Wellerman Come", "When the Levee Breaks", "Love Is All Around",
              "Bro Gozh ma Zadoù", "Duetto buffo di due gatti", "Fanfare for the Common Man", "Waltzing Matilda", "Gloomy Sunday",
              "Thriller", "Say Say Say", "The Girl Is Mine", "Ebony and Ivory", "FourFiveSeconds", "Снова в СССР", "Barcelona",
              "God Save the King", "Help!", "Yellow Submarine", "Let It Be", "A Hard Day's Night", "Magical Mystery Tour",
              "Black Sabbath", "Fear of the Dark", "Back in Black", "Atom Heart Mother", "A Saucerful of Secrets", "A Kind of Magic",
              "The Miracle", "The Man Who Sold the World", "Made in Heaven", "Blackstar", "Faith", "Spirit", "Heaven", "Lights",
              "Breathe", "Peter Gabriel", "David Bowie", "Body Language", "Trouble", "Sacrifice", "Down to Earth", "Time", "X",
              "Ultra", "Discovery", "Islands", "Eric Clapton", "Fleetwood Mac", "Elton John", "Genesis", "Yes", "Deep Purple",
              "Fever", "Crazy", "Honey", "Domino", "Supreme", "Kids", "Drama", "Talk", "Wish", "Wild Life", "Freedom! '90"}
MUSIC_CAP = {"The Beatles": 14, "Queen": 10, "Pink Floyd": 8, "David Bowie": 8, "Elton John": 6, "Led Zeppelin": 6, "Iron Maiden": 4,
             "Black Sabbath": 4, "Deep Purple": 4, "Judas Priest": 3, "Depeche Mode": 4, "Coldplay": 6, "Ed Sheeran": 4, "Adele": 5,
             "The Rolling Stones": 6, "Oasis": 5, "The Who": 5, "Genesis": 3, "Yes": 3, "Jethro Tull": 3, "King Crimson": 3,
             "Paul McCartney": 4, "John Lennon": 5, "Mike Oldfield": 3, "Motörhead": 2, "Robbie Williams": 3, "Spice Girls": 3,
             "Dire Straits": 4, "Kate Bush": 5, "The Cure": 4, "Arctic Monkeys": 4, "Blur": 4, "One Direction": 2, "Harry Styles": 2}
MUSIC_DEFAULT_CAP = 3
BEATLES = {"John Lennon", "Paul McCartney", "George Harrison", "Ringo Starr"}
BEATLES_1970 = {"The Long and Winding Road", "I Me Mine", "Two of Us", "Dig a Pony", "I've Got a Feeling", "One After 909", "For You Blue", "Dig It"}
# members credited with band songs: only their own solo records may keep their name
SOLO_ONLY = {"David Gilmour": {"About Face", "On an Island", "David Gilmour", "Rattle That Lock"},
             "Roger Waters": {"The Pros and Cons of Hitch Hiking", "Amused to Death", "Radio K.A.O.S.", "Is This the Life We Really Want?"},
             "Richard Wright": {"Wet Dream", "Broken China"}, "Freddie Mercury": {"Mr. Bad Guy", "Living on My Own"},
             "Brian May": {"Back to the Light", "Too Much Love Will Kill You"}, "Syd Barrett": {"The Madcap Laughs", "Barrett"}}
MUSIC_TARGET = 230

# ============================================================== films: British, picked by hand, with a genre for the picture
FILMS = {
    "action": ["Quantum of Solace", "Mission: Impossible", "Kingsman: The Golden Circle", "The Man from U.N.C.L.E.", "The King's Man",
               "Never Say Never Again", "Where Eagles Dare", "The Gentlemen", "RocknRolla", "Layer Cake", "Snatch", "The Ipcress File",
               "Dredd", "Argylle", "The Bank Job", "Wrath of Man", "The Long Good Friday", "Sexy Beast", "Hanna",
               "Revolver", "Force 10 from Navarone", "The Eagle Has Landed", "Funeral in Berlin"],
    "noir": ["The Day of the Jackal", "Tinker Tailor Soldier Spy", "The Spy Who Came in from the Cold", "The Lodger: A Story of the London Fog",
             "Stage Fright", "Jamaica Inn", "Young and Innocent", "Sabotage", "Secret Agent", "The Man Who Knew Too Much", "Murder!",
             "Blackmail", "Peeping Tom", "Night and the City", "Odd Man Out", "The Fallen Idol", "Our Man in Havana", "Eastern Promises",
             "Sleuth", "A Haunting in Venice", "Evil Under the Sun", "The Mirror Crack'd", "Murder, She Said", "Gosford Park",
             "Witness for the Prosecution", "The Servant", "Repulsion", "10 Rillington Place", "Mona Lisa", "Bronson", "Get Carter"],
    "war": ["Battle of Britain", "Zulu", "A Night to Remember", "Sink the Bismarck!", "In Which We Serve", "The Dam Busters", "The Cruel Sea",
            "The Life and Death of Colonel Blimp", "49th Parallel", "Hope and Glory", "Operation Mincemeat", "Their Finest", "The Hill",
            "'71", "Bloody Sunday", "Hunger", "The Wind That Shakes the Barley", "Michael Collins", "Enigma", "The Imitation Game",
            "Anthropoid", "Joyeux Noël", "Charlotte Gray", "The Four Feathers", "Oh! What a Lovely War", "The Charge of the Light Brigade",
            "Khartoum", "Zulu Dawn", "Testament of Youth", "They Shall Not Grow Old", "Land and Freedom", "Blitz"],
    "history": ["Elizabeth", "Elizabeth: The Golden Age", "The Favourite", "The Young Victoria", "The Madness of King George", "Mrs. Brown",
                "Victoria and Abdul", "Mary Queen of Scots", "A Man for All Seasons", "Anne of the Thousand Days", "Becket", "Cromwell",
                "The Private Life of Henry VIII", "Lady Jane", "Young Winston", "Amazing Grace", "The Duchess", "Barry Lyndon",
                "Tom Jones", "Howards End", "A Room with a View", "Maurice", "The Remains of the Day", "Sense and Sensibility",
                "Emma", "Becoming Jane", "Bright Star", "Topsy-Turvy", "Mr. Turner", "Wilde", "Carrington", "Iris", "Suffragette",
                "Belle", "The Dig", "The Lost King", "Peterloo", "Outlaw King", "Spencer", "Downton Abbey", "Tess", "Far from the Madding Crowd",
                "Jane Eyre", "Brideshead Revisited", "Atonement", "Oliver Twist", "Great Expectations", "The Personal History of David Copperfield",
                "Nicholas Nickleby", "Vanity Fair", "The Go-Between", "The French Lieutenant's Woman", "A Passage to India", "Gandhi",
                "Chariots of Fire", "The Man Who Would Be King", "Excalibur", "Henry V", "Richard III", "Much Ado About Nothing",
                "Macbeth", "Coriolanus", "The Merchant of Venice", "Restoration", "The Draughtsman's Contract", "Orlando",
                "Lady Macbeth", "The Electrical Life of Louis Wain", "Mary Shelley", "Goodbye Christopher Robin", "Miss Potter",
                "The Invisible Woman", "Stan and Ollie", "The Aeronauts", "The Man Who Knew Infinity", "Belfast", "Mr Jones"],
    "horror": ["28 Weeks Later", "28 Years Later", "The Descent", "Dog Soldiers", "Dracula", "The Curse of Frankenstein", "The Mummy",
               "The Hound of the Baskervilles", "Dracula: Prince of Darkness", "The Brides of Dracula", "The Innocents", "The Haunting",
               "Village of the Damned", "Witchfinder General", "The Woman in Black", "Eden Lake", "Hellbound: Hellraiser II",
               "Under the Skin", "Saint Maud", "Censor", "His House", "The Ritual", "Dead of Night", "Night of the Demon",
               "Quatermass and the Pit", "The Quatermass Xperiment", "Theatre of Blood", "The Abominable Dr. Phibes", "Last Night in Soho",
               "Men", "The Wicker Man", "The Company of Wolves", "Kill List", "Attack the Block"],
    "scifi": ["Moon", "Sunshine", "Children of Men", "Never Let Me Go", "Ex Machina", "Monsters", "The Day of the Triffids",
              "Things to Come", "The Man Who Fell to Earth", "Zardoz", "Event Horizon", "Flash Gordon", "High-Rise", "Code 46",
              "Nineteen Eighty-Four", "1984", "The Hitchhiker's Guide to the Galaxy", "Civil War", "Black Mirror: Bandersnatch"],
    "comedy": ["Monty Python's The Meaning of Life", "And Now for Something Completely Different", "Time Bandits", "The World's End",
               "Four Lions", "In the Loop", "The Death of Stalin", "Death at a Funeral", "Kind Hearts and Coronets", "Passport to Pimlico",
               "Whisky Galore!", "The Man in the White Suit", "Genevieve", "Doctor at Sea", "The Mouse That Roared", "Those Magnificent Men in their Flying Machines",
               "The Return of the Pink Panther", "A Shot in the Dark", "The Pink Panther Strikes Again", "Withnail and I", "Local Hero",
               "Brassed Off", "Calendar Girls", "Waking Ned", "East Is East", "Bend It Like Beckham", "Submarine", "The Inbetweeners Movie",
               "Hot Fuzz", "St Trinian's", "Nuns on the Run", "Wimbledon", "Educating Rita", "Shirley Valentine", "Made in Dagenham",
               "The Lady in the Van", "Paddington", "The Ladykillers", "Erik the Viking", "Jabberwocky", "Ali G Indahouse",
               "Kinky Boots", "Pirate Radio", "Death at a Funeral", "See How They Run", "Wicked Little Letters", "The Duke",
               "Mrs. Harris Goes to Paris", "Saltburn", "Dad's Army", "Absolutely Fabulous: The Movie", "Eddie the Eagle", "I Give It a Year"],
    "romance": ["Love Actually", "About Time", "Notting Hill", "Sliding Doors", "About a Boy", "Bridget Jones: The Edge of Reason",
                "Bridget Jones's Baby", "Bridget Jones: Mad About the Boy", "The Holiday", "One Day", "Brief Encounter", "Brooklyn",
                "An Education", "Love, Rosie", "Last Christmas", "Yesterday", "Me Before You", "Enchanted April", "Shadowlands",
                "The End of the Affair", "Summertime", "Room at the Top", "Darling", "Two for the Road", "Alfie", "Georgy Girl",
                "God's Own Country", "Weekend", "All of Us Strangers", "Ammonite", "The Deep Blue Sea", "Lady Chatterley's Lover",
                "We Live in Time", "Mrs Henderson Presents"],
    "drama": ["The Father", "Room", "The Banshees of Inisherin", "Aftersun", "I, Daniel Blake", "Kes", "This Is England", "Fish Tank",
              "Secrets & Lies", "Vera Drake", "Happy-Go-Lucky", "Another Year", "Naked", "Life Is Sweet", "Mr. Turner", "45 Years",
              "Notes on a Scandal", "The Lost Daughter", "My Beautiful Laundrette", "The Loneliness of the Long Distance Runner",
              "Saturday Night and Sunday Morning", "A Taste of Honey", "This Sporting Life", "Look Back in Anger", "Billy Liar",
              "If....", "Sunday, Bloody Sunday", "Women in Love", "The Prime of Miss Jean Brodie", "Goodbye, Mr. Chips", "To Sir, with Love",
              "Distant Voices, Still Lives", "Riff-Raff", "My Name Is Joe", "Sweet Sixteen", "The Angels' Share", "The Old Oak",
              "Control", "Nowhere Boy", "Philomena", "The Railway Man", "Living", "Empire of Light", "Steve Jobs", "We Need to Talk About Kevin",
              "Lean on Pete", "Locke", "Boy A", "Dirty Pretty Things", "Hunger", "Shame", "The Constant Gardener", "The Ghost Writer",
              "Rocketman", "Judy", "Florence Foster Jenkins", "The Best Exotic Marigold Hotel", "Quartet", "Venus", "Ladies in Lavender",
              "Little Voice", "Hilary and Jackie", "Blinded by the Light", "Sing Street", "The Commitments", "Bohemian Rhapsody",
              "Back to Black", "Kneecap", "Hard Truths", "Bird", "How to Have Sex", "Red Road", "Ratcatcher", "Morvern Callar",
              "The Magdalene Sisters", "In the Name of the Father", "My Left Foot", "The Crying Game", "Calvary", "The Guard",
              "Withnail and I", "Trainspotting", "T2 Trainspotting", "Shallow Grave", "Slow West", "Never Let Me Go"],
    "anim": ["Early Man", "A Shaun the Sheep Movie: Farmageddon", "The Pirates! In an Adventure with Scientists!", "Arthur Christmas",
             "Wallace and Gromit: Vengeance Most Fowl", "Chicken Run", "Flushed Away", "Peter Rabbit", "Peter Rabbit 2: The Runaway",
             "Paddington in Peru", "The Amazing Maurice", "Ron's Gone Wrong", "Shaun the Sheep: The Beast of Mossy Bottom"],
    "fantasy": ["Fantastic Beasts and Where to Find Them", "Fantastic Beasts: The Crimes of Grindelwald", "Fantastic Beasts: The Secrets of Dumbledore",
                "The Chronicles of Narnia: The Lion, the Witch and the Wardrobe", "The Chronicles of Narnia: Prince Caspian",
                "Highlander", "Legend", "The Imaginarium of Doctor Parnassus", "Stardust", "The Green Knight", "Nanny McPhee",
                "Nanny McPhee and the Big Bang", "The Secret Garden", "Chitty Chitty Bang Bang", "Jason and the Argonauts",
                "The Thief of Bagdad", "The Golden Voyage of Sinbad", "Clash of the Titans", "One Million Years B.C.", "Mary Poppins Returns",
                "Christopher Robin", "A Monster Calls", "Miss Peregrine's Home for Peculiar Children", "The Water Horse", "A Boy Called Christmas",
                "The Kid Who Would Be King", "MirrorMask", "Return to Oz", "The Red Shoes", "A Matter of Life and Death", "Black Narcissus",
                "The Tales of Hoffmann", "I Know Where I'm Going!", "A Canterbury Tale", "Pan", "Poor Things"],
    "music": ["A Hard Day's Night", "Help!", "Tommy", "Quadrophenia", "Pink Floyd: Live at Pompeii", "Spice World", "Velvet Goldmine",
              "Backbeat", "24 Hour Party People", "The Great Rock 'n' Roll Swindle", "Bugsy Malone", "Scrooge", "Amy", "Let It Be",
              "Little Shop of Horrors", "The Song Remains the Same", "Celebration Day"],
    "adventure": ["The African Queen", "Seven Years in Tibet", "Robin Hood", "Lawrence of Arabia", "The Bounty", "Greystoke: The Legend of Tarzan, Lord of the Apes",
                  "Captain Horatio Hornblower R.N.", "The Four Musketeers", "Robin and Marian", "Born Free", "The Duellists",
                  "Touching the Void", "Everest", "King Arthur: Legend of the Sword", "Centurion", "The Eagle", "Ironclad",
                  "Kon-Tiki", "Walkabout", "The Emerald Forest", "A High Wind in Jamaica"],
    "sport": ["The Damned United", "Goal!", "Green Street", "Fighting with My Family", "Bend It Like Beckham", "Ronaldo"],
}
FILM_DROP_IDS = {"Q1356395"}  # the 2004 Alfie remake; the 1966 film stays
# listed above, but the best-known film of that name is not British, or a remake would take its place
FILM_DROP_TITLES = {"Clash of the Titans", "Mission: Impossible", "Blitz", "Village of the Damned", "Ronaldo", "Celebration Day",
                    "Room", "The Lost Daughter", "Steve Jobs", "Kneecap", "Calvary", "The Guard", "Michael Collins", "Mary Poppins Returns",
                    "Christopher Robin", "A Monster Calls", "Miss Peregrine's Home for Peculiar Children", "Return to Oz",
                    "The Chronicles of Narnia: The Lion, the Witch and the Wardrobe", "The Chronicles of Narnia: Prince Caspian",
                    "The Water Horse", "Pan", "Little Shop of Horrors", "Civil War", "Seven Years in Tibet", "Robin Hood", "Kon-Tiki",
                    "Robin and Marian", "A Haunting in Venice", "The Holiday", "Joyeux Noël", "The Four Feathers", "Spencer",
                    "The Ghost Writer", "The Secret Garden", "Sense and Sensibility", "Shaun the Sheep: The Beast of Mossy Bottom"}

def film_genre(title):
    for g, titles in FILMS.items():
        if title in titles:
            return g
    return None

# ============================================================== pick
out, genres, seen = [], {}, set()
per_creator = Counter()
music_new = 0

def add(kind, qid, year, title, creator, f):
    key = (kind, title)
    if key in existing or key in seen:
        return False
    seen.add(key)
    out.append(f"{kind}|{qid}|{year}|{title}|{creator}|{f}")
    return True

for kind, qid, year, title, creator, sl in rows:
    year = int(year)
    f = fame(sl)
    if kind == "stage":
        if title in STAGE_DROP:
            continue
        add(kind, qid, year, title, STAGE_FIX.get(title, creator), f)
    elif kind == "art":
        if title not in ART_DROP:
            add(kind, qid, year, title, creator, f)
    elif kind == "book":
        if title in BOOK_DROP or f"{title}|{qid}" in BOOK_DROP:
            continue
        creator = BOOK_FIX_CREATOR.get(title, creator)
        cap = BOOK_CAP.get(creator, 6)
        if per_creator[creator] >= cap:
            continue
        year = BOOK_FIX_YEAR.get(title, year)
        if add(kind, qid, year, BOOK_RENAME.get(title, title), creator, f):
            per_creator[creator] += 1
    elif kind == "film":
        g = film_genre(title)
        if g and title not in FILM_DROP_TITLES and qid not in FILM_DROP_IDS and add(kind, qid, year, title, creator, f):
            genres[title] = g
    elif kind == "music":
        if title in MUSIC_DROP or any(w in title.lower() for w in MUSIC_DROP_WORDS) or music_new >= MUSIC_TARGET:
            continue
        who = MUSIC_FIX.get(title) or (creator if creator in ARTISTS else None)
        if who in BEATLES and (year < 1970 or title in BEATLES_1970):
            who = "The Beatles"
        if who in SOLO_ONLY and title not in SOLO_ONLY[who] and title not in MUSIC_FIX:
            who = "Pink Floyd" if who == "Syd Barrett" and year < 1969 else None
        if not who:
            continue
        year = MUSIC_FIX_YEAR.get(title, year)
        title = MUSIC_RENAME.get(title, title)
        if per_creator["m:" + who] >= MUSIC_CAP.get(who, MUSIC_DEFAULT_CAP):
            continue
        if add(kind, qid, year, title, who, f):
            per_creator["m:" + who] += 1
            music_new += 1

(HERE / "wikidata-rows-2.txt").write_text("\n".join(out) + "\n", encoding="utf-8")
(HERE / "film-genres-2.json").write_text(json.dumps(genres, ensure_ascii=False, indent=1), encoding="utf-8")
print(Counter(l.split("|")[0] for l in out), len(out))
missing_films = [t for g in FILMS.values() for t in g if t not in genres and ("film", t) not in existing]
print("listed films not found:", len(missing_films), missing_films[:40])

# ============================================================== write into content/games/britain.ts
# britain.ts also holds hand-written blocks (games, television, comics, history) that build.py does not know,
# so the second batch is inserted between markers instead of rebuilding the file.
START, END = "  // === SECOND BATCH: Wikidata, December 2026 (tools/britain-data/curate.py) ===", "  // === END OF SECOND BATCH ==="
js = lambda v: json.dumps(v, ensure_ascii=False)
batch = []
for line in sorted(out, key=lambda l: (int(l.split("|")[2]), l.split("|")[3])):
    kind, qid, year, title, creator, f = line.split("|")
    extra = f", {js(genres[title])}" if kind == "film" else ""
    batch.append(f"  [{js(qid)}, {js(title)}, {year}, {js(creator)}, {js(kind)}, {f}{extra}],")
path = ROOT / "content/games/britain.ts"
src = path.read_text(encoding="utf-8")
if START in src:
    src = src[: src.index(START)] + src[src.index(END) + len(END) + 1 :]
anchor = "  // === BRITISH VIDEO GAMES"
assert anchor in src, "anchor not found"
src = src.replace(anchor, START + "\n" + "\n".join(batch) + "\n" + END + "\n" + anchor, 1)
total = len(re.findall(r'^  \["', src, re.M))
src = re.sub(r"from Chaucer to now \(\d+ cards\)", f"from Chaucer to now ({total} cards)", src, count=1)
src = src.replace("retrieved 21 Nov 2026 with", "retrieved 21 Nov and 11 Dec 2026 with", 1)
if "second batch" not in src.split("const rows")[0]:
    src = src.replace('//   It only decides the "Classics" deck. Hand-added rows have an estimated fame.',
                      '//   It only decides the "Classics" deck. Hand-added rows have an estimated fame; the second batch\n'
                      '//   (Dec 2026, curate.py) uses its number of Wikipedia editions, capped at 65.', 1)
path.write_text(src, encoding="utf-8")
print("britain.ts:", total, "cards")
