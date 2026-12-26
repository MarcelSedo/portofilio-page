// The twelve patrons of the Home: who they are, how grand they are, and how they
// speak; their likenesses are in patronArt.ts. Rank 1 write to anyone; rank 2 only to a respectable Home; rank 3 only to an esteemed one.

import type { Verdict } from "./standing";

export interface Patron {
  id: string;
  name: string;
  address: string;
  rank: 1 | 2 | 3;
  voice: Record<Verdict, string[]>;
}

export const PATRONS: Patron[] = [
  /* ------------------------------------------------------------ rank 1: anyone */
  {
    id: "ottery",
    name: "The Reverend Mr Septimus Ottery",
    address: "St Swithin's Vicarage, Hampshire",
    rank: 1,
    voice: {
      perfect: ["Oh, how lovely. I shall mention you in Sunday's sermon. Favourably, for once.", "The parish is quite overcome. Mrs Pruett wept, and she has not wept since the Jubilee."],
      good: ["Very nearly. I shall pray about the rest.", "Most of it was quite right, and the rest was… brave. We admire bravery in Hampshire."],
      poor: ["I am sure you meant well. I say that at a great many funerals.", "The parish was very kind about it. That is rather what worries me."],
      awful: ["I shall not complain. I shall simply pray for you, at some length, in public.", "Forgive them, for they know not what they hang. Nobody else will."],
    },
  },
  {
    id: "lyle",
    name: "Mr Cuthbert Lyle",
    address: "The Electric Palace, Hastings",
    rank: 1,
    voice: {
      perfect: ["Packed house, Miss Wren! Standing room only. I'll put your name on the bill.", "That's what I call a picture show. Same again next week, if you please."],
      good: ["Not bad, not bad. Half the stalls stayed till the end.", "Did the job. Mostly. I've seen worse matinées."],
      poor: ["Folk asked for their money back. I gave it them. Out of my own pocket, mind.", "Hastings is a forgiving town, Miss Wren. It's been tested tonight."],
      awful: ["I've had better crowds for a fire drill. I'll be writing to someone else.", "My projectionist walked out, and he once sat through a nitrate fire."],
    },
  },
  {
    id: "trott",
    name: "Mr Barnaby Trott",
    address: "The Theatre Royal, Drury Lane",
    rank: 1,
    voice: {
      perfect: ["Bravo! Bravissimo! Seven curtain calls, and two of them were for you.", "A triumph, darling. I shall claim the idea was mine by Tuesday."],
      good: ["The second act sagged, darling, but the house forgave it.", "Charming. Not a standing ovation, but nobody threw anything."],
      poor: ["The critics have used the word ‘brave’, darling. We both know what that means.", "We closed after one night. A record, of sorts."],
      awful: ["Darling, I have seen pantomime horses with a firmer grasp of period.", "The audience laughed. It was not, I fear, a comedy."],
    },
  },
  {
    id: "stokes",
    name: "Miss Hermione Stokes",
    address: "The Lit & Phil, Newcastle upon Tyne",
    rank: 1,
    voice: {
      perfect: ["Spot on. The members argued about it till midnight, which is the highest praise Newcastle gives.", "Canny work, Miss Wren. I'll tell them you're not as London as you sound."],
      good: ["Near enough. We had a good argument about the rest.", "Mostly right. We're a library, we notice the rest."],
      poor: ["The members were polite about it. Newcastle is never polite unless it's disappointed.", "We've a book on the subject, Miss Wren. I'll post it to you. Twice."],
      awful: ["Did you read my letter at all, or just weigh it?", "I've seen better sense in a coal scuttle. And we have a great many coal scuttles."],
    },
  },
  /* ------------------------------------------------------------ rank 2: a respectable Home */
  {
    id: "quill",
    name: "Miss Dorothea Quill",
    address: "The Ladies' Literary Circle, Bath",
    rank: 2,
    voice: {
      perfect: ["The Circle was in raptures. Mrs Dancy fainted, but she does that.", "Impeccable. I have struck three people off my list for doubting you."],
      good: ["Adequate, Miss Wren. In Bath we would call it promising, which is not a compliment.", "Nearly right. The Circle has agreed not to mention the rest. Often."],
      poor: ["The Circle has asked me to say it was ‘interesting’. I shall not.", "We are a literary circle, Miss Wren. We can read. That was the trouble."],
      awful: ["I have kept every letter you sent me. I am now considering what to do with them.", "Bath has survived the Romans and the Georgians. It may not survive this."],
    },
  },
  {
    id: "finch",
    name: "Professor Aldous Finch",
    address: "Merton Street, Oxford",
    rank: 2,
    voice: {
      perfect: ["Unimpeachable. I had prepared three objections and used none of them.", "Correct in every particular. I find it faintly irritating."],
      good: ["A pass, Miss Wren. A lower second, but a pass.", "Largely sound. The footnotes, so to speak, were a disgrace."],
      poor: ["I shall assume the parcel was rearranged by the railway.", "My undergraduates do this sort of thing. I do not invite them to dinner."],
      awful: ["I have marked forty years of examinations and never once wanted to set fire to one. Until now.", "Remarkable. Wrong in ways I had not thought possible. I may write a paper."],
    },
  },
  {
    id: "brackenbury",
    name: "Mrs Winifred Brackenbury",
    address: "The Grand Hotel, Scarborough",
    rank: 2,
    voice: {
      perfect: ["Everyone who matters was there, and they all said so. Twice.", "Divine! The Mayoress is green with envy, and on her it shows."],
      good: ["Very nice, dear. Not ‘divine’, but very nice.", "Most of it was lovely. I stood in front of the rest."],
      poor: ["The Mayoress asked if it was a joke. I said yes. Was I right?", "I had to send the band in early to drown it out."],
      awful: ["I shall have to winter in Harrogate until people forget.", "My guests left before the sandwiches. Nobody in Scarborough leaves before the sandwiches."],
    },
  },
  {
    id: "pemberton",
    name: "Colonel Hugh Pemberton",
    address: "The Admiralty Club, Pall Mall",
    rank: 2,
    voice: {
      perfect: ["Capital. Ran like a good campaign. Mentioned in dispatches, Miss Wren.", "Exactly as ordered. The Club stood you a toast."],
      good: ["Objective mostly taken. Casualties acceptable.", "Not bad. Wouldn't court-martial you for it."],
      poor: ["Lost the flank, Miss Wren. Lost it badly.", "The Club was polite. The Club is never polite. Draw your own conclusions."],
      awful: ["I have seen retreats better organised than this. I was in several.", "Disgraceful. Struck off the Christmas list, and I don't keep one."],
    },
  },
  /* ------------------------------------------------------------ rank 3: an esteemed Home */
  {
    id: "ashworth",
    name: "Lady Constance Ashworth",
    address: "Ashworth Hall, Northamptonshire",
    rank: 3,
    voice: {
      perfect: ["It will do. From me, Miss Wren, that is a sonnet.", "Quite correct. The Duchess noticed, and the Duchess notices nothing."],
      good: ["Nearly. One forgives nearly, once.", "Most of it was suitable. I had the rest moved to the servants' corridor."],
      poor: ["How very modern of you.", "I shan't say anything. I shall simply not write again for some time."],
      awful: ["I gather this sort of thing is admired somewhere. Not here.", "I have had the room aired. Twice. And the footmen given the evening off, out of decency."],
    },
  },
  {
    id: "featherstonehaugh",
    name: "Mrs Arabella Featherstonehaugh",
    address: "Belgrave Square, London",
    rank: 3,
    voice: {
      perfect: ["Darling, it was the event of the Season. I shall pretend I thought of it.", "Perfection! Three engagements and a duel were announced in front of it."],
      good: ["Lovely, darling. Very nearly the thing.", "People were kind. In Belgravia that is a warning, but a mild one."],
      poor: ["Darling, how brave. I couldn't. I simply couldn't.", "I'm told it was the talk of the evening. Behind fans, mostly."],
      awful: ["I shall be dining out on this for weeks, though not, I fear, in the way you'd hope.", "Darling, I've cut people for less. I've cut my sister for less."],
    },
  },
  {
    id: "gage",
    name: "Sir Percival Gage",
    address: "Gage Court, Shropshire",
    rank: 3,
    voice: {
      perfect: ["First rate! Hung it in the hall. The dogs approve, and they're particular.", "Splendid show. Better than the county ball, and nobody was sick."],
      good: ["Decent effort. Clean over most of the fences.", "Good enough for Shropshire. Not quite good enough for me."],
      poor: ["Refused at the water jump, Miss Wren.", "The neighbours came round to look. I wish they hadn't."],
      awful: ["Wouldn't hang it in the stables. The horses have standards.", "I've shot better arrangements than this. With a twelve-bore."],
    },
  },
  {
    id: "fitzwilliam",
    name: "Lord Ambrose Fitzwilliam",
    address: "Fitzwilliam House, Edinburgh",
    rank: 3,
    voice: {
      perfect: ["Faultless. I shall tell Edinburgh you are almost Scottish.", "Correct to the last frame. I am unused to it and find I rather like it."],
      good: ["Satisfactory. In Edinburgh, that is a warm embrace.", "Nearly. We are a patient city, but we keep a ledger."],
      poor: ["I see. We shall say no more about it, and think a great deal.", "Edinburgh has noted it. Edinburgh notes everything."],
      awful: ["I have known funerals with more sense of occasion. Several of them were mine to arrange.", "Remarkable. I shall have the room re-consecrated."],
    },
  },
];

export const patronByName = (name: string) => PATRONS.find((p) => p.name === name) ?? PATRONS[0];
