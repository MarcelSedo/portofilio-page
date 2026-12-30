// Where a maker is filed in the Archive: people under their surname, groups under their name without "The".
const GROUPS = new Set(["All Saints","Arctic Monkeys","Band Aid","Bee Gees","Black Sabbath","Clean Bandit","Cocteau Twins","Dead or Alive","Deep Purple","Def Leppard","Depeche Mode","Derek and the Dominos","Dire Straits","Everything but the Girl","Fleetwood Mac","Florence and the Machine","Franz Ferdinand","Girls Aloud","Iron Maiden","Jethro Tull","Joy Division","Judas Priest","Katrina and the Waves","King Crimson","La Roux","Led Zeppelin","Little Mix","Little Simz","M People","Massive Attack","Massive Attack and Elizabeth Fraser","Massive Attack and Shara Nelson","One Direction","Pink Floyd","Procol Harum","Queen and David Bowie","Sex Pistols","Shakespears Sister","Siouxsie and the Banshees","Spice Girls","Wet Leg","X-Ray Spex","Monty Python","Charli XCX","Geoffrey of Monmouth","Gundulf of Rochester","Elias of Dereham","Henry of Reynes","James of St George","Foster and Partners","Medieval masons","Norman masons","Neolithic builders"]);
const PARTICLES = /\b(du|le|de|De|van|von|Le|Vaughan|Lloyd) (?!Malcolm)\S+$/;
export function fileUnder(maker: string): { key: string; tab: string; letter: string } {
  let tab: string;
  if (/^The /.test(maker)) tab = maker.slice(4) + ", The";
  else if (!maker.includes(" ") || GROUPS.has(maker)) tab = maker;
  else {
    const first = maker.split(/ & | and |, /)[0];
    const rest = maker.slice(first.length);
    if (!first.includes(" ")) tab = maker;
    else {
      const m = first.match(PARTICLES);
      const sur = m ? m[0] : first.split(" ").pop()!;
      tab = `${sur}, ${first.slice(0, first.length - sur.length).trim()}${rest}`;
    }
  }
  tab = tab[0].toUpperCase() + tab.slice(1);
  const key = tab.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return { key, tab, letter: key[0].toUpperCase() };
}
