/* ══════════════════════════════════════════════════════════════
   Procedural question generators.
   Curated banks give a category its voice; generators give it
   depth, so a 50-question marathon never runs dry.
   Every generator takes (difficulty, rng) and returns one
   question in the same shape as data-banks.js.
   ══════════════════════════════════════════════════════════════ */

/* ── Reference data ─────────────────────────────────────────── */
const COUNTRIES = [
  ["France", "Paris", "Europe"], ["Germany", "Berlin", "Europe"], ["Spain", "Madrid", "Europe"],
  ["Italy", "Rome", "Europe"], ["Portugal", "Lisbon", "Europe"], ["Greece", "Athens", "Europe"],
  ["Norway", "Oslo", "Europe"], ["Sweden", "Stockholm", "Europe"], ["Finland", "Helsinki", "Europe"],
  ["Denmark", "Copenhagen", "Europe"], ["Poland", "Warsaw", "Europe"], ["Austria", "Vienna", "Europe"],
  ["Hungary", "Budapest", "Europe"], ["Ireland", "Dublin", "Europe"], ["Netherlands", "Amsterdam", "Europe"],
  ["Belgium", "Brussels", "Europe"], ["Switzerland", "Bern", "Europe"], ["Czechia", "Prague", "Europe"],
  ["Croatia", "Zagreb", "Europe"], ["Romania", "Bucharest", "Europe"], ["Iceland", "Reykjavík", "Europe"],
  ["Ukraine", "Kyiv", "Europe"], ["Serbia", "Belgrade", "Europe"], ["Bulgaria", "Sofia", "Europe"],

  ["Japan", "Tokyo", "Asia"], ["China", "Beijing", "Asia"], ["India", "New Delhi", "Asia"],
  ["South Korea", "Seoul", "Asia"], ["Thailand", "Bangkok", "Asia"], ["Vietnam", "Hanoi", "Asia"],
  ["Indonesia", "Jakarta", "Asia"], ["Philippines", "Manila", "Asia"], ["Malaysia", "Kuala Lumpur", "Asia"],
  ["Pakistan", "Islamabad", "Asia"], ["Bangladesh", "Dhaka", "Asia"], ["Nepal", "Kathmandu", "Asia"],
  ["Iran", "Tehran", "Asia"], ["Iraq", "Baghdad", "Asia"], ["Turkey", "Ankara", "Asia"],
  ["Saudi Arabia", "Riyadh", "Asia"], ["Jordan", "Amman", "Asia"], ["Mongolia", "Ulaanbaatar", "Asia"],
  ["Kazakhstan", "Astana", "Asia"], ["Sri Lanka", "Colombo", "Asia"],

  ["Egypt", "Cairo", "Africa"], ["Nigeria", "Abuja", "Africa"], ["Kenya", "Nairobi", "Africa"],
  ["Ethiopia", "Addis Ababa", "Africa"], ["Ghana", "Accra", "Africa"], ["Morocco", "Rabat", "Africa"],
  ["Botswana", "Gaborone", "Africa"], ["Tanzania", "Dodoma", "Africa"], ["Uganda", "Kampala", "Africa"],
  ["Senegal", "Dakar", "Africa"], ["Zimbabwe", "Harare", "Africa"], ["Algeria", "Algiers", "Africa"],
  ["Tunisia", "Tunis", "Africa"], ["Cameroon", "Yaoundé", "Africa"], ["Zambia", "Lusaka", "Africa"],

  ["Canada", "Ottawa", "North America"], ["Mexico", "Mexico City", "North America"],
  ["Cuba", "Havana", "North America"], ["Jamaica", "Kingston", "North America"],
  ["Guatemala", "Guatemala City", "North America"], ["Costa Rica", "San José", "North America"],
  ["Panama", "Panama City", "North America"], ["United States", "Washington, D.C.", "North America"],

  ["Brazil", "Brasília", "South America"], ["Argentina", "Buenos Aires", "South America"],
  ["Chile", "Santiago", "South America"], ["Peru", "Lima", "South America"],
  ["Colombia", "Bogotá", "South America"], ["Venezuela", "Caracas", "South America"],
  ["Ecuador", "Quito", "South America"], ["Guyana", "Georgetown", "South America"],
  ["Uruguay", "Montevideo", "South America"], ["Paraguay", "Asunción", "South America"],

  ["Australia", "Canberra", "Oceania"], ["New Zealand", "Wellington", "Oceania"],
  ["Fiji", "Suva", "Oceania"], ["Papua New Guinea", "Port Moresby", "Oceania"]
];

const ELEMENTS = [
  ["H", "Hydrogen", 1], ["He", "Helium", 2], ["Li", "Lithium", 3], ["Be", "Beryllium", 4],
  ["B", "Boron", 5], ["C", "Carbon", 6], ["N", "Nitrogen", 7], ["O", "Oxygen", 8],
  ["F", "Fluorine", 9], ["Ne", "Neon", 10], ["Na", "Sodium", 11], ["Mg", "Magnesium", 12],
  ["Al", "Aluminium", 13], ["Si", "Silicon", 14], ["P", "Phosphorus", 15], ["S", "Sulfur", 16],
  ["Cl", "Chlorine", 17], ["Ar", "Argon", 18], ["K", "Potassium", 19], ["Ca", "Calcium", 20],
  ["Ti", "Titanium", 22], ["Cr", "Chromium", 24], ["Mn", "Manganese", 25], ["Fe", "Iron", 26],
  ["Co", "Cobalt", 27], ["Ni", "Nickel", 28], ["Cu", "Copper", 29], ["Zn", "Zinc", 30],
  ["Br", "Bromine", 35], ["Ag", "Silver", 47], ["Sn", "Tin", 50], ["I", "Iodine", 53],
  ["Pt", "Platinum", 78], ["Au", "Gold", 79], ["Hg", "Mercury", 80], ["Pb", "Lead", 82],
  ["U", "Uranium", 92], ["W", "Tungsten", 74], ["Xe", "Xenon", 54], ["Ba", "Barium", 56]
];

const ANIMAL_FACTS = [
  ["the fastest land animal", "Cheetah", ["Lion", "Pronghorn", "Greyhound"]],
  ["the largest living bird", "Ostrich", ["Emu", "Albatross", "Condor"]],
  ["the only mammal capable of true flight", "Bat", ["Flying squirrel", "Colugo", "Sugar glider"]],
  ["the largest big cat", "Tiger", ["Lion", "Jaguar", "Leopard"]],
  ["a mammal that lays eggs", "Platypus", ["Otter", "Beaver", "Capybara"]],
  ["the tallest land animal", "Giraffe", ["Elephant", "Moose", "Camel"]],
  ["the slowest mammal", "Sloth", ["Koala", "Tortoise", "Manatee"]],
  ["the loudest land animal", "Howler monkey", ["Lion", "Elephant", "Hyena"]],
  ["a group of lions", "A pride", ["A pack", "A herd", "A troop"]],
  ["the largest species of shark", "Whale shark", ["Great white shark", "Basking shark", "Tiger shark"]],
  ["the animal with the longest lifespan", "Greenland shark", ["Galápagos tortoise", "Blue whale", "Koi carp"]],
  ["the largest land carnivore", "Polar bear", ["Grizzly bear", "Siberian tiger", "Lion"]]
];

const VOCAB = [
  ["Ephemeral", "lasting a very short time"], ["Ubiquitous", "present everywhere at once"],
  ["Gregarious", "sociable and fond of company"], ["Laconic", "using very few words"],
  ["Tenacious", "holding firmly, persistent"], ["Ambivalent", "having mixed feelings"],
  ["Meticulous", "showing great attention to detail"], ["Candid", "truthful and straightforward"],
  ["Prudent", "acting with care for the future"], ["Zealous", "showing great energy for a cause"],
  ["Obsolete", "no longer in use, out of date"], ["Lucid", "clear and easy to understand"],
  ["Voracious", "having a huge appetite"], ["Reticent", "reluctant to speak"],
  ["Astute", "shrewd, quick to see an advantage"], ["Benevolent", "kind and generous"],
  ["Frugal", "sparing with money or resources"], ["Innate", "present from birth, inborn"],
  ["Placate", "to soothe someone's anger"], ["Verbose", "using more words than needed"],
  ["Resilient", "able to recover quickly"], ["Arduous", "requiring hard, sustained effort"],
  ["Eloquent", "fluent and persuasive in speech"], ["Novice", "a person new to an activity"],
  ["Pragmatic", "dealing with things practically"], ["Abundant", "existing in large quantities"],
  ["Diligent", "steady and careful in work"], ["Trivial", "of very little importance"],
  ["Skeptical", "not easily convinced, doubting"], ["Alleviate", "to make a problem less severe"]
];

const INVENTIONS = [
  ["the telephone", "Alexander Graham Bell", ["Thomas Edison", "Guglielmo Marconi", "Nikola Tesla"]],
  ["the light bulb's first commercial version", "Thomas Edison", ["Michael Faraday", "James Watt", "Alexander Graham Bell"]],
  ["the World Wide Web", "Tim Berners-Lee", ["Vint Cerf", "Bill Gates", "Steve Jobs"]],
  ["penicillin", "Alexander Fleming", ["Louis Pasteur", "Jonas Salk", "Robert Koch"]],
  ["the printing press in Europe", "Johannes Gutenberg", ["William Caxton", "Aldus Manutius", "Benjamin Franklin"]],
  ["the theory of general relativity", "Albert Einstein", ["Isaac Newton", "Niels Bohr", "Max Planck"]],
  ["the first successful powered aeroplane", "The Wright brothers", ["Louis Blériot", "Amelia Earhart", "Otto Lilienthal"]],
  ["radioactivity research that won two Nobel Prizes", "Marie Curie", ["Lise Meitner", "Rosalind Franklin", "Dorothy Hodgkin"]],
  ["the periodic table's original arrangement", "Dmitri Mendeleev", ["Antoine Lavoisier", "John Dalton", "Robert Boyle"]],
  ["the polio vaccine", "Jonas Salk", ["Edward Jenner", "Alexander Fleming", "Louis Pasteur"]]
];

/* author, best-known work */
const AUTHORS = [
  ["George Orwell", "Animal Farm"], ["Harper Lee", "To Kill a Mockingbird"],
  ["Mary Shelley", "Frankenstein"], ["Bram Stoker", "Dracula"],
  ["Charles Dickens", "A Christmas Carol"], ["Emily Brontë", "Wuthering Heights"],
  ["Charlotte Brontë", "Jane Eyre"], ["J. R. R. Tolkien", "The Hobbit"],
  ["Herman Melville", "Moby-Dick"], ["Leo Tolstoy", "War and Peace"],
  ["Miguel de Cervantes", "Don Quixote"], ["F. Scott Fitzgerald", "The Great Gatsby"],
  ["Aldous Huxley", "Brave New World"], ["Ray Bradbury", "Fahrenheit 451"],
  ["Chinua Achebe", "Things Fall Apart"], ["Toni Morrison", "Beloved"],
  ["Franz Kafka", "The Metamorphosis"], ["Homer", "The Odyssey"],
  ["Dante Alighieri", "The Divine Comedy"], ["Jane Austen", "Emma"],
  ["Oscar Wilde", "The Picture of Dorian Gray"], ["Virginia Woolf", "Mrs Dalloway"],
  ["Gabriel García Márquez", "Love in the Time of Cholera"], ["Alice Walker", "The Color Purple"],
  ["Kazuo Ishiguro", "The Remains of the Day"], ["Yann Martel", "Life of Pi"]
];

/* painter, best-known work */
const PAINTERS = [
  ["Leonardo da Vinci", "The Last Supper"], ["Vincent van Gogh", "Sunflowers"],
  ["Edvard Munch", "The Scream"], ["Johannes Vermeer", "Girl with a Pearl Earring"],
  ["Sandro Botticelli", "The Birth of Venus"], ["Salvador Dalí", "The Persistence of Memory"],
  ["Grant Wood", "American Gothic"], ["Katsushika Hokusai", "The Great Wave off Kanagawa"],
  ["Georges Seurat", "A Sunday Afternoon on the Island of La Grande Jatte"],
  ["Gustav Klimt", "The Kiss"], ["Frida Kahlo", "The Two Fridas"], ["Édouard Manet", "Olympia"]
];

/* director, film */
const DIRECTORS = [
  ["Steven Spielberg", "Jurassic Park"], ["Christopher Nolan", "Inception"],
  ["Martin Scorsese", "Goodfellas"], ["Alfred Hitchcock", "Psycho"],
  ["Francis Ford Coppola", "The Godfather"], ["Ridley Scott", "Alien"],
  ["James Cameron", "Avatar"], ["Peter Jackson", "The Fellowship of the Ring"],
  ["Quentin Tarantino", "Kill Bill"], ["Bong Joon-ho", "Parasite"],
  ["Hayao Miyazaki", "Spirited Away"], ["Greta Gerwig", "Lady Bird"],
  ["Stanley Kubrick", "The Shining"], ["Jordan Peele", "Get Out"],
  ["Guillermo del Toro", "Pan's Labyrinth"], ["Wes Anderson", "The Grand Budapest Hotel"],
  ["Denis Villeneuve", "Arrival"], ["Sofia Coppola", "Lost in Translation"]
];

/* artist, album */
const ALBUMS = [
  ["Pink Floyd", "The Wall"], ["The Beatles", "Abbey Road"], ["Michael Jackson", "Bad"],
  ["Nirvana", "Nevermind"], ["Fleetwood Mac", "Rumours"], ["Amy Winehouse", "Back to Black"],
  ["Radiohead", "OK Computer"], ["Bob Marley", "Exodus"], ["Prince", "Purple Rain"],
  ["Beyoncé", "Lemonade"], ["Kendrick Lamar", "good kid, m.A.A.d city"],
  ["Adele", "21"], ["Queen", "A Night at the Opera"], ["Miles Davis", "Kind of Blue"],
  ["Taylor Swift", "1989"], ["Daft Punk", "Random Access Memories"]
];

/* acronym, expansion */
const ACRONYMS = [
  ["USB", "Universal Serial Bus"], ["GPU", "Graphics Processing Unit"],
  ["API", "Application Programming Interface"], ["URL", "Uniform Resource Locator"],
  ["PDF", "Portable Document Format"], ["GPS", "Global Positioning System"],
  ["ROM", "Read-Only Memory"], ["SSD", "Solid State Drive"],
  ["LAN", "Local Area Network"], ["OS", "Operating System"],
  ["FTP", "File Transfer Protocol"], ["HTML", "HyperText Markup Language"],
  ["JSON", "JavaScript Object Notation"], ["CSS", "Cascading Style Sheets"],
  ["SMTP", "Simple Mail Transfer Protocol"], ["BIOS", "Basic Input/Output System"],
  ["CPU", "Central Processing Unit"], ["AI", "Artificial Intelligence"],
  ["UI", "User Interface"], ["IDE", "Integrated Development Environment"]
];

/* sport, players per side */
const TEAM_SIZES = [
  ["Football (soccer)", 11], ["Basketball", 5], ["Volleyball", 6], ["Ice hockey", 6],
  ["Rugby union", 15], ["Rugby league", 13], ["Cricket", 11], ["Baseball", 9],
  ["Netball", 7], ["Water polo", 7], ["Handball", 7], ["Field hockey", 11]
];

/* event, year */
const HISTORY_EVENTS = [
  ["the Berlin Wall fall", 1989], ["the first Moon landing", 1969],
  ["the sinking of the Titanic", 1912], ["the start of World War I", 1914],
  ["the end of World War II", 1945], ["the French Revolution begin", 1789],
  ["the American Declaration of Independence get signed", 1776],
  ["the Chernobyl disaster", 1986], ["the Soviet Union dissolve", 1991],
  ["Nelson Mandela get released from prison", 1990],
  ["the first successful powered flight by the Wright brothers", 1903],
  ["the Battle of Hastings", 1066], ["Christopher Columbus first reach the Americas", 1492],
  ["the Great Fire of London", 1666], ["India gain independence", 1947],
  ["the Magna Carta get sealed", 1215], ["the Wall Street Crash", 1929],
  ["the first iPhone go on sale", 2007], ["the Apollo 13 mission", 1970],
  ["the Spanish Armada sail against England", 1588]
];

/* sport, where it is played / what it uses */
const SPORT_KIT = [
  ["Badminton", "a shuttlecock"], ["Golf", "a tee"], ["Snooker", "a cue"],
  ["Archery", "a quiver"], ["Fencing", "an épée"], ["Curling", "a stone and broom"],
  ["Cricket", "a wicket"], ["Boxing", "a mouthguard and gloves"],
  ["Table tennis", "a paddle"], ["Polo", "a mallet on horseback"],
  ["Judo", "a gi and belt"], ["Rowing", "an oar and shell"]
];

/* ── Helpers ────────────────────────────────────────────────── */
function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }

function pickN(arr, n, rng, exclude) {
  const pool = arr.filter(x => !exclude || !exclude.includes(x));
  const out = [];
  while (out.length < n && pool.length) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return out;
}

function randInt(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }

/* Build 3 numeric distractors that are close but never equal. */
function numericDistractors(answer, rng, spread) {
  const s = spread || Math.max(2, Math.round(Math.abs(answer) * 0.18));
  const set = new Set();
  let guard = 0;
  while (set.size < 3 && guard++ < 60) {
    const delta = randInt(rng, 1, s) * (rng() < 0.5 ? -1 : 1);
    const v = answer + delta;
    if (v !== answer && v >= 0) set.add(v);
  }
  while (set.size < 3) set.add(answer + set.size + 1);
  return [...set];
}

const fmt = n => n.toLocaleString("en-US");

/* ── Generators ─────────────────────────────────────────────── */
const GENERATORS = {

  geography(difficulty, rng) {
    const row = pick(COUNTRIES, rng);
    const [country, capital, continent] = row;
    const sameContinent = COUNTRIES.filter(c => c[2] === continent && c[0] !== country);
    const pool = sameContinent.length >= 3 ? sameContinent : COUNTRIES.filter(c => c[0] !== country);

    const modes = difficulty === "easy"
      ? ["capital", "continent"]
      : difficulty === "medium"
        ? ["capital", "country", "continent"]
        : ["country", "capital"];

    const mode = pick(modes, rng);

    if (mode === "capital") {
      const wrong = pickN(pool, 3, rng).map(c => c[1]);
      return q(`What is the capital of ${country}?`, [capital, ...wrong], difficulty);
    }
    if (mode === "country") {
      const wrong = pickN(pool, 3, rng).map(c => c[0]);
      return q(`${capital} is the capital of which country?`, [country, ...wrong], difficulty);
    }
    const others = ["Europe", "Asia", "Africa", "North America", "South America", "Oceania"].filter(c => c !== continent);
    return q(`On which continent is ${country}?`, [continent, ...pickN(others, 3, rng)], difficulty);
  },

  science(difficulty, rng) {
    const useElement = difficulty !== "easy" || rng() < 0.5;

    if (useElement) {
      const el = pick(ELEMENTS, rng);
      const [sym, name, num] = el;
      const others = ELEMENTS.filter(e => e[1] !== name);

      if (difficulty === "hard" && rng() < 0.45) {
        const wrong = numericDistractors(num, rng, 6);
        return q(`What is the atomic number of ${name.toLowerCase()}?`, [String(num), ...wrong.map(String)], "hard");
      }
      if (rng() < 0.5) {
        const wrong = pickN(others, 3, rng).map(e => e[0]);
        return q(`What is the chemical symbol for ${name.toLowerCase()}?`, [sym, ...wrong], difficulty);
      }
      const wrong = pickN(others, 3, rng).map(e => e[1]);
      return q(`Which element has the chemical symbol '${sym}'?`, [name, ...wrong], difficulty);
    }

    const [clue, answer, wrong] = pick(ANIMAL_FACTS, rng);
    return q(`Which animal is ${clue}?`, [answer, ...wrong], difficulty);
  },

  history(difficulty, rng) {
    if (rng() < 0.45) {
      const [thing, who, wrong] = pick(INVENTIONS, rng);
      return q(`Who is credited with ${thing}?`, [who, ...wrong], difficulty);
    }
    const [event, year] = pick(HISTORY_EVENTS, rng);
    const spread = difficulty === "hard" ? 4 : difficulty === "medium" ? 9 : 22;
    const wrong = numericDistractors(year, rng, spread);
    return q(`In which year did ${event}?`, [String(year), ...wrong.map(String)], difficulty);
  },

  arts(difficulty, rng) {
    if (rng() < 0.6) {
      const row = pick(AUTHORS, rng);
      return pairQ(AUTHORS, row, rng, difficulty,
        w => `Who wrote '${w}'?`,
        a => `Which of these books did ${a} write?`);
    }
    const row = pick(PAINTERS, rng);
    return pairQ(PAINTERS, row, rng, difficulty,
      w => `Who painted '${w}'?`,
      a => `Which of these works is by ${a}?`);
  },

  screen(difficulty, rng) {
    if (rng() < 0.55) {
      const row = pick(DIRECTORS, rng);
      return pairQ(DIRECTORS, row, rng, difficulty,
        w => `Who directed '${w}'?`,
        a => `Which film did ${a} direct?`);
    }
    const row = pick(ALBUMS, rng);
    return pairQ(ALBUMS, row, rng, difficulty,
      w => `Which artist released the album '${w}'?`,
      a => `Which album was released by ${a}?`);
  },

  tech(difficulty, rng) {
    if (difficulty === "hard" && rng() < 0.3) {
      const n = randInt(rng, 4, 12);
      return q(`How many distinct values can ${n} bits represent?`,
        [fmt(Math.pow(2, n)), fmt(Math.pow(2, n) - 1), fmt(Math.pow(2, n + 1)), fmt(Math.pow(2, n - 1))],
        "hard", `2 to the power of ${n}.`);
    }
    const row = pick(ACRONYMS, rng);
    return pairQ(ACRONYMS, row, rng, difficulty,
      w => `Which abbreviation stands for '${w}'?`,
      a => `What does '${a}' stand for?`, 0.4);
  },

  sports(difficulty, rng) {
    if (rng() < 0.5) {
      const [sport, n] = pick(TEAM_SIZES, rng);
      const others = TEAM_SIZES.filter(s => s[1] !== n).map(s => s[1]);
      const wrong = pickN([...new Set(others)], 3, rng);
      return q(`How many players per side are on the pitch in ${sport.toLowerCase()}?`,
        [String(n), ...wrong.map(String)], difficulty);
    }
    const row = pick(SPORT_KIT, rng);
    return pairQ(SPORT_KIT, row, rng, difficulty,
      w => `Which sport uses ${w}?`,
      a => `Which of these does ${a.toLowerCase()} use?`);
  },

  general(difficulty, rng) {
    const feeders = ["geography", "science", "history", "words", "arts", "screen", "tech", "sports", "math"];
    return GENERATORS[pick(feeders, rng)](difficulty, rng);
  },

  words(difficulty, rng) {
    const [word, meaning] = pick(VOCAB, rng);
    const others = VOCAB.filter(v => v[0] !== word);

    if (difficulty === "hard" || (difficulty === "medium" && rng() < 0.5)) {
      const wrong = pickN(others, 3, rng).map(v => v[0]);
      return q(`Which word means '${meaning}'?`, [word, ...wrong], difficulty);
    }
    const wrong = pickN(others, 3, rng).map(v => capitalise(v[1]));
    return q(`What does '${word}' mean?`, [capitalise(meaning), ...wrong], difficulty);
  },

  math(difficulty, rng) {
    if (difficulty === "easy") return mathEasy(rng);
    if (difficulty === "medium") return mathMedium(rng);
    return mathHard(rng);
  }
};

function capitalise(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/**
 * Two-column tables give two questions each: name the maker from
 * the work, or name the work from the maker. `bias` is the chance
 * of asking the first form.
 */
function pairQ(rows, row, rng, difficulty, askMaker, askWork, bias) {
  const others = rows.filter(r => r[0] !== row[0]);
  if (rng() < (bias === undefined ? 0.55 : bias)) {
    return q(askMaker(row[1]), [row[0], ...pickN(others, 3, rng).map(r => String(r[0]))], difficulty);
  }
  return q(askWork(row[0]), [String(row[1]), ...pickN(others, 3, rng).map(r => String(r[1]))], difficulty);
}

function mathEasy(rng) {
  const kind = randInt(rng, 0, 3);

  if (kind === 0) {
    const a = randInt(rng, 12, 89), b = randInt(rng, 12, 89);
    return numQ(`What is ${a} + ${b}?`, a + b, rng, "easy", undefined, `${a} + ${b} = ${fmt(a + b)}.`);
  }
  if (kind === 1) {
    const a = randInt(rng, 40, 99), b = randInt(rng, 10, 39);
    return numQ(`What is ${a} − ${b}?`, a - b, rng, "easy", undefined, `${a} − ${b} = ${fmt(a - b)}.`);
  }
  if (kind === 2) {
    const a = randInt(rng, 3, 12), b = randInt(rng, 3, 12);
    return numQ(`What is ${a} × ${b}?`, a * b, rng, "easy", 12, `${a} × ${b} = ${fmt(a * b)}.`);
  }
  const b = randInt(rng, 3, 12), ans = randInt(rng, 3, 12);
  return numQ(`What is ${b * ans} ÷ ${b}?`, ans, rng, "easy", 6, `${b * ans} ÷ ${b} = ${ans}.`);
}

function mathMedium(rng) {
  const kind = randInt(rng, 0, 4);

  if (kind === 0) {
    const a = randInt(rng, 12, 39), b = randInt(rng, 11, 25);
    return numQ(`What is ${a} × ${b}?`, a * b, rng, "medium", undefined, `${a} × ${b} = ${fmt(a * b)}.`);
  }
  if (kind === 1) {
    const pct = pick([10, 15, 20, 25, 40, 60, 75], rng);
    const base = randInt(rng, 4, 24) * 20;
    const answer = Math.round(base * pct / 100);
    return numQ(`What is ${pct}% of ${fmt(base)}?`, answer, rng, "medium", undefined,
      `${pct}% = ${pct}/100, so ${pct}/100 × ${fmt(base)} = ${fmt(answer)}.`);
  }
  if (kind === 2) {
    const n = randInt(rng, 11, 25);
    return numQ(`What is ${n} squared?`, n * n, rng, "medium", 40, `${n} × ${n} = ${fmt(n * n)}.`);
  }
  if (kind === 3) {
    const start = randInt(rng, 2, 12), step = randInt(rng, 3, 9);
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    return numQ(`What comes next: ${seq.join(", ")}, …?`, start + 4 * step, rng, "medium", step + 4,
      `The sequence adds ${step} each time.`);
  }
  const a = randInt(rng, 2, 9), b = randInt(rng, 3, 15), c = randInt(rng, 2, 12);
  return numQ(`What is ${a} × ${b} + ${c}?`, a * b + c, rng, "medium", undefined,
    `${a} × ${b} = ${fmt(a * b)}, then + ${c} = ${fmt(a * b + c)}.`);
}

function mathHard(rng) {
  const kind = randInt(rng, 0, 4);

  if (kind === 0) {
    const a = randInt(rng, 3, 9), b = randInt(rng, 4, 12), c = randInt(rng, 2, 9);
    return numQ(`Using order of operations: ${a} + ${b} × ${c} = ?`, a + b * c, rng, "hard", 14,
      `Multiplication first: ${b} × ${c} = ${b * c}, then add ${a}.`);
  }
  if (kind === 1) {
    const base = randInt(rng, 2, 6), exp = randInt(rng, 3, 5);
    const answer = Math.pow(base, exp);
    return numQ(`What is ${base} to the power of ${exp}?`, answer, rng, "hard", undefined,
      `${Array(exp).fill(base).join(" × ")} = ${fmt(answer)}.`);
  }
  if (kind === 2) {
    const a = randInt(rng, 3, 12), x = randInt(rng, 3, 15), b = randInt(rng, 5, 40);
    return numQ(`Solve for x: ${a}x + ${b} = ${a * x + b}`, x, rng, "hard", 6,
      `Subtract ${b}, then divide by ${a}.`);
  }
  if (kind === 3) {
    const start = randInt(rng, 2, 6), ratio = randInt(rng, 2, 4);
    const seq = [start, start * ratio, start * ratio * ratio, start * Math.pow(ratio, 3)];
    return numQ(`What comes next: ${seq.join(", ")}, …?`, start * Math.pow(ratio, 4), rng, "hard", null,
      `Each term multiplies by ${ratio}.`);
  }
  const primes = [17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  const composites = [21, 25, 27, 33, 35, 39, 49, 51, 55, 57, 63, 65, 69, 77, 81, 85, 87, 91, 93, 95];
  const p = pick(primes, rng);
  return q("Which of these numbers is prime?", [String(p), ...pickN(composites, 3, rng).map(String)], "hard",
    "A prime has exactly two divisors: 1 and itself.");
}

function numQ(text, answer, rng, difficulty, spread, fact) {
  const wrong = numericDistractors(answer, rng, spread || undefined);
  return q(text, [fmt(answer), ...wrong.map(fmt)], difficulty, fact);
}
