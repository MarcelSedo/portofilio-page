// What a work can be said to be about. Patrons' letters of the open kind ask for a mood, not a movement:
// there are several good answers, and the patron remarks on each work you chose with the line written here.
// Fix or add freely: one line per work, "title | maker | kind | theme: what a patron sees in it; ...".

import type { Kind } from "./data";

export type Theme = "love" | "loss" | "faith" | "fear" | "power" | "class" | "nature" | "childhood" | "war" | "laughter" | "mind" | "memory" | "defiance" | "journey";

export interface Reading {
  title: string;
  creator: string;
  kind: Kind;
  themes: Partial<Record<Theme, string>>;
}

const LINES = `
Pride and Prejudice | Jane Austen | book | love: two people argue their way into it; class: ten thousand a year, and everyone counting; laughter: Mr Collins proposes
Frankenstein | Mary Shelley | book | fear: a thing opens its yellow eye; loss: every one he loves is taken from him; power: a man who makes life and will not look after it; nature: ice, Alps and lightning; mind: a student who cannot stop
Wuthering Heights | Emily Brontë | book | love: love like weather, and as merciful; loss: he begs a dead woman to haunt him; nature: the moor is in every room; fear: a small cold hand at the window; class: a stable boy who comes back rich
Jane Eyre | Charlotte Brontë | book | love: she will have him as an equal or not at all; defiance: a poor, plain girl says no; fear: laughter from the attic; childhood: the red room and the cold school; faith: conscience before happiness
A Christmas Carol | Charles Dickens | book | faith: a hard man changed in one night; memory: he is made to look at his own past; fear: a dead partner's face in the door knocker; class: a clerk and one lump of coal; childhood: Tiny Tim, and the boy left alone at school
Great Expectations | Charles Dickens | book | class: a blacksmith's boy ashamed of his boots; memory: every clock stopped at twenty to nine; love: he loves her against reason; childhood: a boy, a graveyard and a convict
Alice's Adventures in Wonderland | Lewis Carroll | book | childhood: a child who takes nonsense seriously; laughter: a tea party with no room and no manners; mind: logic with its collar undone; journey: down, and down, and down; power: a queen with one remedy for everything
Treasure Island | Robert Louis Stevenson | book | journey: a map, a ship and a doubtful crew; childhood: a boy among pirates; fear: the tapping of a blind man's stick
Strange Case of Dr Jekyll and Mr Hyde | Robert Louis Stevenson | book | fear: a door in a side street; mind: one man, and both of him; class: respectability with something in the cellar
Dracula | Bram Stoker | book | fear: a guest who must be invited in; journey: a ship arrives with nobody alive; faith: a crucifix pressed into the hand; love: brides, blood and a great deal unsaid
Robinson Crusoe | Daniel Defoe | book | journey: shipwreck, and twenty-eight years; faith: he learns to pray alone; mind: a man keeping accounts so as not to go mad; nature: an island to be tamed; fear: one footprint in the sand
Gulliver's Travels | Jonathan Swift | book | journey: four voyages, each one worse; laughter: a war about boiled eggs; power: a giant tied down by small men
Paradise Lost | John Milton | book | faith: to justify the ways of God to men; defiance: better to reign in Hell; loss: hand in hand out of Eden; power: a rebellion in Heaven; war: angels with cannon
The Rime of the Ancient Mariner | Samuel Taylor Coleridge | book | journey: a ship becalmed at the end of the world; faith: he blesses the water snakes, and is saved; nature: one albatross, dearly paid for; fear: the dead men rise and work the ropes; memory: a tale he must tell for ever
I Wandered Lonely as a Cloud | William Wordsworth | book | nature: ten thousand daffodils; memory: they come back to him on the couch; mind: solitude made cheerful
Ode to a Nightingale | John Keats | book | nature: a bird he cannot see in the dark; loss: youth grows pale, and dies; mind: do I wake or sleep?; memory: the same song Ruth heard
In Memoriam A.H.H. | Alfred Tennyson | book | loss: seventeen years of missing one friend; faith: honest doubt that ends in trust; love: better to have loved and lost; memory: a dark house and a door
The Tyger | William Blake | book | nature: fearful symmetry in the forest; faith: did he who made the Lamb make thee?; fear: burning eyes in the night; power: what dread hand?
The Waste Land | T. S. Eliot | book | loss: a generation walking over London Bridge; memory: April, mixing memory and desire; mind: a heap of broken images; war: Europe after the guns
Mrs Dalloway | Virginia Woolf | book | memory: one June day, and thirty years inside it; mind: we hear people think; war: a soldier who did not come home, though he did; class: a party, and who is asked; love: the ones not married
Nineteen Eighty-Four | George Orwell | book | power: a boot, and a poster that watches; fear: Room 101; defiance: a man buys a diary; love: two people in a rented room; memory: the past rewritten every morning
Animal Farm | George Orwell | book | power: some are more equal than others; laughter: pigs in trousers, until it stops being funny; defiance: the animals chase out the farmer; class: who works, and who has the milk
Peter Pan | J. M. Barrie | stage | childhood: a boy who will not grow up; journey: second to the right, and straight on till morning; loss: the window is barred when he comes back; memory: mothers forget, and so do children
Hamlet | William Shakespeare | stage | loss: a son in black at a wedding; mind: thinking until it is too late; power: a crown taken through the ear; fear: a ghost upon the battlements
Macbeth | William Shakespeare | stage | power: a crown, and what it costs; fear: a dagger that is not there; mind: she cannot wash her hands; war: it opens on a battlefield; love: a marriage of two murderers
King Lear | William Shakespeare | stage | loss: he carries her in; power: a king gives it away; mind: an old man shouting at a storm; nature: the heath, in the worst of weathers
Romeo and Juliet | William Shakespeare | stage | love: five days from first sight to the tomb; loss: a letter comes too late; defiance: a girl refuses her father; war: two families in the street with swords
A Midsummer Night's Dream | William Shakespeare | stage | love: four lovers and one careless fairy; laughter: a weaver with the head of an ass; nature: a wood that has its own opinions; mind: who dreamed whom?
The Tempest | William Shakespeare | stage | power: a duke who gives his magic back; journey: a shipwreck that was arranged; nature: an island full of noises; loss: our revels now are ended; love: she has never seen a young man
The Importance of Being Earnest | Oscar Wilde | stage | laughter: a handbag?; love: she could only love a man called Ernest; class: triviality taken seriously by the best people
Pygmalion | George Bernard Shaw | stage | class: a duchess made of vowels; laughter: small talk that goes badly wrong; defiance: she throws his slippers at him
An Inspector Calls | J. B. Priestley | stage | class: a family who only did a little harm each; loss: a girl nobody asked about; defiance: the daughter will not pretend again; fear: the telephone rings
Waiting for Godot | Samuel Beckett | stage | laughter: hats, boots and a carrot; mind: nothing happens, twice; faith: they wait for somebody; loss: a road, a tree, and no one coming
Ophelia | John Everett Millais | art | loss: a girl sings as she goes under; nature: every weed on the bank is named; love: flowers given back; mind: grief has turned her wits
The Hay Wain | John Constable | art | nature: a cart, a river and a great deal of sky; memory: the view he grew up with; childhood: his own boyhood on the Stour
The Fighting Temeraire | J. M. W. Turner | art | loss: a great ship goes to be broken up; memory: Trafalgar towed away by steam; war: a warship's last evening; nature: a sunset larger than the ship
Rain, Steam and Speed | J. M. W. Turner | art | nature: weather with a bridge in it; power: iron coming straight at us; journey: the Great Western in a hurry
The Nightmare | Henry Fuseli | art | fear: a thing sits on her chest; mind: a dream you can weigh; love: desire with a bad conscience
The Lady of Shalott | John William Waterhouse | art | loss: three candles, two gone out; love: she looked once at a knight; journey: a boat that goes only one way; defiance: she left the loom, curse and all; nature: reeds in the evening
The Light of the World | William Holman Hunt | art | faith: he knocks; the handle is on our side; nature: brambles and starlight at an old door; mind: a door only we can open
The Awakening Conscience | William Holman Hunt | art | faith: grace comes in through a window; class: a kept woman in a room too new; love: the wrong kind, seen all at once; defiance: she stands up from his knee
The Last of England | Ford Madox Brown | art | journey: they do not look back at the cliffs; loss: a country getting smaller; class: no work, and a cold deck; love: her hand in his, and a baby's in hers
Marriage A-la-Mode | William Hogarth | art | laughter: everyone is ruined by the sixth picture; love: there is none, and that is the joke; class: a title sold for a dowry
Mr and Mrs Andrews | Thomas Gainsborough | art | class: he owns everything in the picture; nature: wheat, cloud and Suffolk; love: a marriage of two estates
Bubbles | John Everett Millais | art | childhood: a boy looks up at a bubble; loss: it is about to burst; memory: his own grandson, five years old
Messiah | George Frideric Handel | music | faith: the whole house stands up; loss: a man of sorrows; power: King of kings, and trumpets
The Lark Ascending | Ralph Vaughan Williams | music | nature: a bird goes up until you lose it; memory: an England that may never have been; faith: something very like a prayer
The Planets | Gustav Holst | music | war: Mars, in five beats to the bar; laughter: Jupiter in high spirits; mind: seven moods of one man; journey: outwards, until the voices fade
Enigma Variations | Edward Elgar | music | love: it begins with his wife; laughter: a bulldog falls into the river; memory: friends, one after another; loss: Nimrod, which we play for the dead
Jerusalem | Hubert Parry | music | faith: and did those feet?; nature: a green and pleasant land; defiance: I will not cease from mental fight; class: dark Satanic mills
Dido and Aeneas | Henry Purcell | music | love: a queen, and a man who sails; loss: remember me, but forget my fate; journey: he has an empire to found; power: witches meddle in it
War Requiem | Benjamin Britten | music | war: Owen's poems among the Latin; loss: let us sleep now; faith: a mass that asks questions; defiance: a pacifist's answer to a cathedral
Brief Encounter | David Lean | film | love: a teashop, and nothing done; loss: a hand on her shoulder, and the train; class: people who would never make a scene; memory: she tells it to her husband in her head
The Third Man | Carol Reed | film | fear: a shadow in a doorway; war: a city in four pieces; loss: she walks straight past him; laughter: the cuckoo clock
The Red Shoes | Michael Powell and Emeric Pressburger | film | love: a man or the ballet; power: an impresario who owns people; mind: the shoes will not stop
Lawrence of Arabia | David Lean | film | journey: a dot on the horizon, coming nearer; war: trains, camels and dynamite; power: a man who believed the headlines; nature: the desert, because it is clean; mind: who are you?
Kind Hearts and Coronets | Robert Hamer | film | laughter: eight relations, one actor; class: a dukedom owed to a draper's boy; power: he takes the title one funeral at a time
Kes | Ken Loach | film | childhood: a boy with one good thing; nature: a kestrel on a Barnsley field; class: the pit is waiting for him; loss: we know what is in the bin; defiance: he learns it all from a stolen book
A Matter of Life and Death | Michael Powell and Emeric Pressburger | film | love: a tear on a rose as evidence; war: a pilot with no parachute; faith: Heaven holds a trial; journey: a staircase to the next world; mind: or he is only ill
Night Mail | Harry Watt and Basil Wright | film | journey: this is the night mail crossing the border; class: the men who sort the letters; nature: Scotland at first light; love: letters from the girl and the boy
St Paul's Cathedral | Christopher Wren | architecture | faith: a dome over the ashes; defiance: built again after the Fire; memory: if you seek his monument, look around you; loss: a city burned, and answered
The Crystal Palace | Joseph Paxton | architecture | power: an empire under glass; nature: they built it around the elms; journey: all the world in Hyde Park; class: shilling days
The Cenotaph, Whitehall | Edwin Lutyens | architecture | loss: the empty tomb; memory: two minutes every November; war: the glorious dead
Coventry Cathedral | Basil Spence | architecture | faith: a new church beside the ruined one; war: bombed in one November night; memory: the old walls were left standing; defiance: they decided to build the next morning
Rebecca | Daphne du Maurier | book | fear: Mrs Danvers at the top of the stairs; memory: last night she dreamt of it again; love: a husband who will not say what is wrong; class: she does not know which fork; loss: a great house, burning
Middlemarch | George Eliot | book | love: she marries a mind, and finds dust; class: a town that counts carriages; mind: we hear the squirrel's heart beat; faith: a banker with a past on his knees
A Room of One's Own | Virginia Woolf | book | defiance: she walks on the grass; class: five hundred a year, and a key; mind: thinking, until a beadle interrupts; memory: Shakespeare's sister, whom nobody remembers
Goblin Market | Christina Rossetti | book | fear: little men with too much fruit; love: one sister buys back another; nature: plums, figs and no season for them; childhood: a rhyme to be learned by heart
The Secret Garden | Frances Hodgson Burnett | book | childhood: a cross child with a key; nature: green points coming up through the dirt; loss: a garden locked for a dead wife; faith: they call it Magic, and it works
The Tale of Peter Rabbit | Beatrix Potter | book | childhood: he was told not to; fear: Mr McGregor with a rake; nature: lettuces, beans and radishes; defiance: under the gate, straight away
The Railway Children | Edith Nesbit | book | childhood: three children and a timetable; loss: a father nobody will explain; class: poor for now, and proud of it; journey: every train is going to him; love: steam clears, and there he stands
The Bloody Chamber | Angela Carter | book | fear: one key she must not use; love: a bride, lilies and mirrors; defiance: her mother comes on horseback; power: he has done this before
Sonnets from the Portuguese | Elizabeth Barrett Browning | book | love: she counts the ways; faith: she loves with a childhood's faith; loss: she had expected death, not him
Testament of Youth | Vera Brittain | book | war: a nurse counting the ones she knew; loss: fiancé, friends and brother; memory: she wrote it so that they would not be tidied away; defiance: she fought to get to Oxford, twice
Not Waving but Drowning | Stevie Smith | book | loss: a drowning that everyone took for a greeting; laughter: he was always such a joker; mind: in trouble long before the sea
Nameless and Friendless | Emily Mary Osborn | art | class: a shop where everyone is looking at her price; defiance: she brought the picture all the same; loss: black dress, no ring, rain outside
Scotland Forever! | Elizabeth Thompson, Lady Butler | art | war: the horses are coming at you; fear: it is in the horses' eyes; power: a ton of cavalry, several hundred times
Night and Sleep | Evelyn De Morgan | art | nature: poppies falling on a dim country; mind: sleep, led by the hand; childhood: a mother and her drowsy son
Love's Messenger | Marie Spartali Stillman | art | love: a dove with a letter; nature: roses at the sill; mind: she has stopped her sewing to think
Ruby Loftus Screwing a Breech-Ring | Laura Knight | art | war: a gun, at the beginning of its life; class: a shop girl who learned it in months; defiance: they said it took a man nine years
House | Rachel Whiteread | art | memory: rooms with the air turned solid; loss: a street that was taken away; class: a terrace, treated as a monument
The March of the Women | Ethel Smyth | music | defiance: she conducted it from a prison window with a toothbrush; power: a great many voices at once; faith: a hymn that wants the vote
We'll Meet Again | Vera Lynn | music | war: every barracks had a wireless; love: no date given, only a promise; loss: not all of them did; memory: old soldiers still know every word
Wuthering Heights | Kate Bush | music | love: a hand at the window; fear: she is dead, you understand; nature: a moor in bad weather, danced in a red dress; loss: she cannot get warm
Back to Black | Amy Winehouse | music | loss: a funeral, and the thing in the coffin is a heart; love: he went back to what he knew; memory: the sixties, in mourning
A Taste of Honey | Shelagh Delaney | stage | class: a flat with a view of the gasworks; childhood: a girl having a child; love: the kindest man in it is the one who cannot marry her; defiance: she was nineteen when she wrote it
Top Girls | Caryl Churchill | stage | power: a promotion, and who paid for it; class: one sister left the village; laughter: a dinner party of the dead; loss: a daughter who is called a niece
Bend It Like Beckham | Gurinder Chadha | film | defiance: she goes out in borrowed boots; laughter: a wedding and a cup final on one day; childhood: old enough to choose; love: her father puts down his own old grievance
Orlando | Sally Potter | film | journey: four hundred years without a wrinkle; power: a house she may not own; mind: same person, different sex; love: a Russian princess, and thin ice
Aftersun | Charlotte Wells | film | memory: a holiday on an old tape; loss: she sees now what she did not see then; childhood: eleven, and good at pool; love: a father trying very hard
Emma | Jane Austen | book | love: she arranges everyone's but her own; laughter: she is wrong so confidently; class: a farmer will not do, and then he will; mind: a clever girl, misreading the room
Persuasion | Jane Austen | book | love: eight years late, and in a letter; loss: her bloom had gone early; class: a baronet reading his own name; journey: a fall from the steps at Lyme
To the Lighthouse | Virginia Woolf | book | journey: ten years to cross a bay; loss: Mrs Ramsay, in brackets; childhood: a boy with scissors and a catalogue; memory: an empty house, going on without them
Black Beauty | Anna Sewell | book | nature: the horse tells it himself; class: every new master, a little poorer; childhood: his mother's advice in a meadow; loss: poor Ginger, on a cart
The Mill on the Floss | George Eliot | book | childhood: a brother, a sister and a jam puff; class: aunts who count the linen; nature: the river comes for them; defiance: she cuts off her own hair
Murder on the Orient Express | Agatha Christie | book | journey: snowed up between two stations; fear: the door was chained on the inside; loss: a child, long ago, in another country; power: twelve is the number of a jury
And Then There Were None | Agatha Christie | book | fear: another little figure has gone from the table; power: somebody has decided to be the judge; childhood: a nursery rhyme, followed exactly; memory: each of them knows what they did
Mary Poppins | P. L. Travers | book | childhood: medicine that tastes of strawberry ice; laughter: tea on the ceiling; journey: she came with one wind and left with another
Wolf Hall | Hilary Mantel | book | power: the man who does the king's accounts; class: a blacksmith's boy in a cardinal's house; loss: a wife and two daughters in one summer; memory: he forgets nothing, least of all a slight
Bridget Jones's Diary | Helen Fielding | book | laughter: blue soup for six; love: a man in a dreadful jumper; defiance: she resigns, magnificently; mind: she counts everything and learns nothing
A Vindication of the Rights of Woman | Mary Wollstonecraft | book | defiance: she wrote it in six weeks, in a temper; mind: teach girls to think, she says; power: husbands and kings in one argument
Mrs Beeton's Book of Household Management | Isabella Beeton | book | power: the mistress of a house is as a general; class: what to pay the under-housemaid; laughter: she boils the carrots for two hours
The Gruffalo | Julia Donaldson | book | childhood: every child knows what comes next; fear: tusks, claws and a wart; laughter: he made him up, and there he is; nature: a deep dark wood, with owls
Wide Sargasso Sea | Jean Rhys | book | mind: the woman in the attic speaks; power: he even takes her name; nature: too much blue, too much green; loss: a garden, a home and a self
The Roll Call | Elizabeth Thompson, Lady Butler | art | war: the Grenadiers, afterwards; loss: a gap where a name was called; nature: snow, and birds that are not there for the view; class: privates, painted large
Self-Portrait as the Allegory of Painting | Artemisia Gentileschi | art | defiance: no man could paint himself as Painting; mind: she is not looking at us, she is working; power: sleeves pushed up, like a labourer
Self-Portrait Hesitating between Music and Painting | Angelica Kauffman | art | mind: two gifts, and one life; loss: she presses Music's hand and lets it go; defiance: the harder path is uphill, and she takes it
A Corner of the Artist's Room in Paris | Gwen John | art | mind: a room as quiet as a held breath; class: an attic, a wicker chair, a few flowers; loss: whoever sat there has gone out
The Only Blonde in the World | Pauline Boty | art | loss: Marilyn, a year after; power: everybody owned a picture of her; memory: a film star, glimpsed between two curtains
My Bed | Tracey Emin | art | mind: several days when she could not get up; defiance: she had it carried into the Tate; loss: the party has been over for some time
Pelagos | Barbara Hepworth | art | nature: a bay, held in two arms of wood; memory: the view from her window at St Ives; mind: strings drawn tight between herself and the sea
Movement in Squares | Bridget Riley | art | mind: the floor gives way, and it is only paint; fear: do not stand too close on the stairs
Sissinghurst Castle Garden | Vita Sackville-West and Harold Nicolson | architecture | nature: a garden all in white, for the dusk; love: an odd marriage, planted out; loss: the house she could not inherit, because she was a girl
The London Aquatics Centre | Zaha Hadid | architecture | nature: a wave with a roof on; defiance: for years they said her buildings could not be built; childhood: school swimming lessons, on Mondays
Running Up That Hill | Kate Bush | music | love: if only they could change places; faith: a bargain she would strike with God; defiance: the record company did not care for the title
All Things Bright and Beautiful | Cecil Frances Alexander | music | childhood: every school assembly in the land; nature: small birds, and somebody who made them; faith: a creed, cut down to a child's size; class: one verse is now left out, and rightly
Goldfinger | Shirley Bassey | music | power: a man who loves only gold; fear: brass like a door being kicked in; class: a girl from Tiger Bay, in diamonds
Son of a Preacher Man | Dusty Springfield | music | love: he came visiting with his father; memory: she has not forgotten one word; faith: the Bible was being read in the next room
Unfinished Sympathy | Massive Attack and Shara Nelson | music | love: half a heart, asking for the other half; loss: a woman walking, and nobody turns round; journey: one long street, in one long take
Fleabag | Phoebe Waller-Bridge | film | loss: a friend she will not mention; laughter: she tells us first, and us only; faith: a priest who drinks gin from tins; love: the wrong man, at the bus stop
Derry Girls | Lisa McGee | film | war: a bomb on the bridge, and they are late for school; childhood: four girls and the wee English fella; laughter: a nun who has seen it all; faith: a weeping statue, with an explanation
Suffragette | Sarah Gavron | film | defiance: a stone in a pram; class: a laundry, since she was seven; power: a policeman who knows her name; loss: they take away her boy
The Mousetrap | Agatha Christie | stage | fear: snow, and a cut telephone line; childhood: somebody was once a cruelly treated child; laughter: seventy years, and still nobody will tell you
`;

const KINDS = new Set(["book", "art", "music", "stage", "film", "architecture"]);
export const READINGS: Reading[] = LINES.trim().split("\n").map((line) => {
  const [title, creator, kind, rest] = line.split(" | ");
  if (!KINDS.has(kind)) throw new Error(`readings.ts: ${line}`);
  const themes: Reading["themes"] = {};
  for (const part of rest.split(/; (?=[a-z]+: )/)) {
    const at = part.indexOf(": ");
    themes[part.slice(0, at) as Theme] = part.slice(at + 2);
  }
  return { title, creator, kind: kind as Kind, themes };
});

interface ThemeText {
  /** what the patron asks for; *bold* is what they truly want */
  ask: string[];
  /** why it must be kept out of the room */
  avoid: string[];
  /** who takes offence, for the remark afterwards */
  offended: string;
  /** a line for the evening, true when all three works bear it out */
  line: string;
  noun: string;
}

export const THEMES: Record<Theme, ThemeText> = {
  love: { ask: ["My niece has sworn never to marry, and says love is a thing got up by novelists. Send *three works that might change her mind about love*.", "It is our silver wedding, and my husband and I have been civil all week. I want *three works about love*: the real thing, not the greeting card."], avoid: ["My ward is infatuated with a flautist. *Nothing about love*, I beg you.", "There will be a broken engagement at the table, both halves of it. *Nothing about love*."], offended: "There were tears at one end of the table", line: "Every one of them is a love story, whatever else it pretends to be.", noun: "love" },
  loss: { ask: ["My sister has been a widow since the spring and will not speak of it. Send *three works that know what it is to lose someone*. She will understand.", "My father's chair is still at the table and nobody will sit in it. I want *three works that know about grief*, so that we may begin to talk."], avoid: ["Our neighbour buried her husband in March. *Nothing that dwells on loss*, please.", "My mother-in-law cries at the least thing, and enjoys it. *Nothing sad about the dead*."], offended: "Somebody had to be taken outside", line: "Somebody is missing from each of them, and the work is made around the gap.", noun: "loss" },
  faith: { ask: ["The curate has lost his faith and hopes nobody has noticed. Send *three works that wrestle with belief*, and do not make it easy for him.", "The Bishop comes on Thursday. I want *three works with faith in them*, honest doubt included."], avoid: ["My brother has quarrelled with the Church and will start again at the slightest excuse. *Nothing religious*.", "Two bishops are coming, of different opinions. *Nothing about faith*."], offended: "The argument about religion began before the soup", line: "Each of them asks whether anyone is listening up there.", noun: "faith" },
  fear: { ask: ["My guests say nothing frightens them any more. I want *three works to make them look at the door*.", "It is Hallowe'en and the gas is unreliable. Send *three works that are truly frightening*."], avoid: ["My aunt has a weak heart and a strong will. *Nothing frightening*.", "There will be children on the stairs, listening. *Nothing to frighten them*."], offended: "Somebody screamed, and then everybody did", line: "In each of them, something is waiting that nobody has asked in.", noun: "anything to fear" },
  power: { ask: ["My nephew means to stand for Parliament. Send *three works that show what power does to people*, before it is too late.", "The Board of Directors dines here on Friday. I want *three works about power*. They need not be told why."], avoid: ["The Minister is coming, and he takes everything personally. *Nothing about power*.", "My son is ambitious enough. *Nothing about ambition or power*."], offended: "The most important man in the room asked whether it was meant for him", line: "Each of them asks who gave this person the right.", noun: "power" },
  class: { ask: ["My cook and my cousin have fallen out over who may use the front stairs. Send *three works about class*, and let them both look.", "We are founding a club for working men, and the committee has never met one. *Three works that see how class works*, please."], avoid: ["My husband made his money in glue, and we do not speak of it. *Nothing about class or money*.", "The Duke is coming, and so is his tailor. *Nothing about class*."], offended: "Everyone looked at somebody else's shoes", line: "Look at who opens the doors in each of them, and who walks through.", noun: "class" },
  nature: { ask: ["I am kept indoors by my doctor until May. Send *three works with the open air in them*.", "The factory has taken our last view of a tree. I want *three works that are alive with nature*."], avoid: ["Everyone at my table has hay fever or opinions on hunting. *Nothing about nature*.", "My guests are from the city and proud of it. *No landscape, no weather, no birds*."], offended: "Somebody sneezed, out of principle", line: "The weather in each of them is one of the characters.", noun: "nature" },
  childhood: { ask: ["Our school is fifty years old and the governors have forgotten what a child is. Send *three works that remember childhood*.", "My eldest leaves for school tomorrow. I want *three works about being a child*, and a clean handkerchief."], avoid: ["The guests have left their children at home and mean to enjoy it. *Nothing about childhood*.", "We have six at home already. *Nothing with children in it*."], offended: "Three guests left early to look at sleeping children", line: "Each of them sees the grown-up world from about three feet off the ground.", noun: "childhood" },
  war: { ask: ["The regiment dines here on the eleventh. No flags, Miss Wren: *three works that know what war is*.", "My grandson wants to enlist and has only seen the posters. *Three works about war*, if you please."], avoid: ["The Colonel will be here and must not be started. *Nothing about war*.", "One of my guests came home and has never said what he saw. *Nothing about war*."], offended: "By the fish course the cutlery was in battle order", line: "The guns can be heard in each of them, even where nobody fires.", noun: "war" },
  laughter: { ask: ["We have had a dreadful winter. I want *three works to make a silent table laugh*.", "The new Dean has not smiled since he arrived. *Three works with laughter in them*: it is a wager."], avoid: ["My cousin giggles when she is nervous, and she is always nervous. *Nothing comic*.", "The Dean believes laughter leads to dancing. *Nothing amusing*."], offended: "Somebody began to giggle and could not be stopped", line: "Each of them is laughing at something it takes quite seriously.", noun: "laughter" },
  mind: { ask: ["A doctor from Vienna is staying with us and looks at us strangely. Send *three works that go inside a troubled mind*, to occupy him.", "I have not slept since Tuesday, and I find I am interesting at four in the morning. *Three works about the mind and its tricks*, please."], avoid: ["My brother-in-law has only just come home from the rest cure. *Nothing about madness or dreams*.", "The doctor from Vienna is coming back. *Nothing about the mind*: we shall never be rid of him."], offended: "Everybody looked at one person, very kindly", line: "Each of them happens mostly inside one person's head.", noun: "a troubled mind" },
  memory: { ask: ["My father tells the same story every evening, and lately he tells it differently. Send *three works about memory*.", "We are leaving this house after eighty years. I want *three works that look back*."], avoid: ["My guests are all of an age to begin ‘In my day’. *Nothing nostalgic, nothing about memory*.", "We have agreed not to mention last summer. *Nothing about the past coming back*."], offended: "Somebody said ‘Do you remember’, and there went the evening", line: "In each of them the past walks in without knocking.", noun: "memory" },
  defiance: { ask: ["My daughter has been sent down from Cambridge for making a speech, and I am secretly very proud. *Three works about saying no*, for her room.", "The Suffrage Society meets in my drawing room, behind the good curtains. *Three works with some defiance in them*."], avoid: ["The servants are considering a strike. *Nothing rebellious*.", "The headmistress is coming, and my daughters need no encouragement. *Nothing defiant*."], offended: "By the pudding somebody had made a speech", line: "In each of them somebody is told to sit down, and stands up.", noun: "defiance" },
  journey: { ask: ["I have a trunk, a ticket and cold feet. Send *three works about setting out*, to get me as far as Dover.", "My husband has been to Egypt and nobody else may speak. *Three works about journeys*, better than his."], avoid: ["My nephew wants to run away to sea and is looking for reasons. *Nothing about voyages*.", "My husband has slides of Egypt and is waiting to be asked. *Nothing about travel*."], offended: "And out came the slides of Egypt", line: "Nobody in them ends where they began.", noun: "a journey" },
};
