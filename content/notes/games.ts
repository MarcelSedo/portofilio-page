// Game design notes, written in English by Marcel.
import type { Note } from "./types";

export const gameNotes: Note[] = [
  {
    slug: "before-emma-matchmaking-detective-game",
    category: "games",
    kind: "Essay",
    title: "Before Emma: notes on a matchmaking detective game",
    date: "2026-12-14",
    excerpt:
      "It started as a detective level for Diggy's Adventure. Now it is a game about Harriet Smith, Emma's certainty and the servants nobody asks: a point-and-click where you solve a case by understanding people.",
    body: [
      "## It started with a detective level",
      "The idea came while I was designing a detective level for Diggy's Adventure. It stayed in my head for quite a while after that, mostly because I couldn't code at the time. An idea you can't build is very patient.",
      "There was something else about that level. The player simply had to arrive at the solution. The challenge was less about cracking “who is the murderer” and more about moving the evidence to the right place.",
      "That turns out to be useful. You can't just click around however you like and hope for the best. At the very least, you have to earn the evidence first.",

      "## Clicking less, thinking more",
      "You can also limit the clicking itself. Get it wrong a few times and Emma gives you a proper telling-off. It's a banality, I know, but it solves a real level design problem.",
      "The harder question is the mechanic underneath. How do you stop evidence-gathering from being a mere click-fest? It should ask for interpretation, a bit of repetition and some actual skill.",
      "In practice, a case goes something like this:",
      "1. Get the evidence. You work your way to a clue, sometimes by talking, sometimes by searching and sometimes by winning a minigame.\n2. Make sense of it. You set it against the gossip and the relationships you already know.\n3. Put it where it belongs. The case is solved by moving the right evidence to the right place, not by announcing a name.\n4. Face Emma. Guess wildly a few times and she will let you know about it.",
      "Three things should stop this from becoming routine:",
      "• A relationship map and a dictionary of gossip. You don't just collect what people say. You have to work out what it means and whom it connects.\n• Evidence written in advance. Nothing is random. Every clue belongs to the story from the start, but you still have to find it and read it correctly.\n• Period minigames built on what these characters actually did. Charades, anagrams, verses and embroidery, but also the work of the people below stairs.",
      "What I don't want is a lot of running about. Exploring the grounds may have mattered to a lady of the period, but in a game it feels breathless. I'd rather have a point-and-click that is firmly about people, with the setting there to develop and complete them.",
      "I'd hesitate to call it a social deduction game, since that usually means something like Among Us or Secret Hitler. This is closer to a mix of point-and-click adventure, matchmaking and social investigation.",

      "## Two ways of being Harriet",
      "The story unfolds through what you do, and you get choices. You play as Harriet Smith, a young woman whose love life Emma has decided to manage.",
      "You can oblige Emma, follow her path, ignore the servants and end up with Mr Elton.",
      "Or you can try to understand the case better. You turn your attention to the servants and working people and actually talk to them. Slowly you drift away from Emma, and you end up with the farmer, Mr Robert Martin.",
      "So you can fail without missing a single object, simply by misunderstanding people. Whom do you believe? And is Emma really as good at reading others as she thinks?",
      "That is where the tension lies. Emma is wonderfully sure of herself, often mistaken, and has her quiet prejudices about who is a suitable match for whom. You can't simply ignore her, and you can't simply trust her. Throughout the game you have to weigh her certainty against what you have actually found out.",

      "## Fewer roses, sharper edges",
      "The fashion is for a fussy look, full of pink and flowers. I think this game needs something else. Austen's words are sharp, teasing and full of things said underneath, with fine taste and restraint. The design should be too.",
      "So I want to sharpen the edges and use other colours. I want to look harder at the art and dress of the period, and at British film. Then I'd season it with a certain sharpness, which to my mind suits Austen's style better than roundness does.",

      "## Why Emma, and what might follow",
      "There is a simpler reason too: I'm a fan. Of Austen's irony above all, and of the way she works with subtext. I'm fond of the adaptations as well, especially both versions of Pride and Prejudice, the 1995 series and the 2005 film.",
      "If you need evidence, I can offer two exhibits. The Circumlocution Office is a game inspired by Dickens, in which you're a clerk in an absurd Victorian office. Miss Wren's Home for Misplaced Masterpieces puts you at a Victorian archive desk, among British books, art, music, stage and film. I seem to have a habit.",
      "And Emma is, in a way, an amateur social detective. She observes, interprets and draws conclusions about other people's feelings, often with more confidence than accuracy. I rather like the idea of putting the player in the same position.",
      "It surprised me that this sort of social detective work isn't a bigger trend in Britain. Working out who did what, and who loves whom, looks to me very like a national theatrical pastime.",
      "I also miss more games aimed at Jane Austen. She has a cult following and a huge readership around the world, and she is a natural fit for cosy games. Such games do exist, of course. I'd just like more of them.",
      "Nor does it have to stop at Emma. A series could move through other books and genres, each with a slightly different setting:",
      "• Much Ado About Nothing, Shakespeare's Renaissance comedy\n• Les Liaisons dangereuses, for France\n• Vanity Fair, Thackeray's satire of society during and after the Napoleonic Wars\n• Lady Windermere's Fan, late Victorian high society, with its reputations and hypocrisy",
      "They would work as matchmaking detective stories in the classic social sense. They could also quietly teach you something about society, about the books and about the manners of their time. Quietly is the important word.",
    ],
  },
];
