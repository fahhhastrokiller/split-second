/* ══════════════════════════════════════════════════════════════
   Curated question banks.
   q(text, [correct, ...distractors], difficulty, fact)
   The correct answer is always first here; options are shuffled
   at run time by the engine.
   ══════════════════════════════════════════════════════════════ */

function q(text, options, difficulty, fact) {
  return { text, options, correct: options[0], difficulty, fact: fact || "" };
}

const CATEGORIES = [
  { id: "general",   name: "General Knowledge", icon: "🌐", accent: "#5AA9E6" },
  { id: "science",   name: "Science & Nature",  icon: "🔬", accent: "#35C08A" },
  { id: "geography", name: "Geography",         icon: "🗺️", accent: "#F2B035" },
  { id: "history",   name: "History",           icon: "🏛️", accent: "#C98C5A" },
  { id: "math",      name: "Mathematics",       icon: "📐", accent: "#9B8CF0" },
  { id: "tech",      name: "Tech & Computing",  icon: "💾", accent: "#5AA9E6" },
  { id: "arts",      name: "Arts & Literature", icon: "📚", accent: "#E0857B" },
  { id: "screen",    name: "Film, TV & Music",  icon: "🎬", accent: "#F0555F" },
  { id: "sports",    name: "Sports",            icon: "🏅", accent: "#35C08A" },
  { id: "words",     name: "Language & Words",  icon: "🔤", accent: "#9B8CF0" }
];

const BANKS = {

/* ── General knowledge ──────────────────────────────────────── */
general: [
  q("How many minutes are in a full day?", ["1,440", "1,240", "960", "2,400"], "easy", "24 hours × 60 minutes."),
  q("What is the largest organ of the human body?", ["Skin", "Liver", "Lungs", "Brain"], "easy"),
  q("Which colour is made by mixing blue and yellow paint?", ["Green", "Purple", "Orange", "Brown"], "easy"),
  q("How many sides does a hexagon have?", ["6", "5", "7", "8"], "easy"),
  q("What does the 'www' in a web address stand for?", ["World Wide Web", "Wide World Web", "Web World Wide", "World Web Wide"], "easy"),
  q("Which animal is known as the ship of the desert?", ["Camel", "Horse", "Llama", "Donkey"], "easy"),
  q("How many players are on a standard football (soccer) team on the pitch?", ["11", "10", "12", "9"], "easy"),
  q("What is the freezing point of water in Fahrenheit?", ["32°F", "0°F", "100°F", "48°F"], "easy"),
  q("Which planet do we live on?", ["Earth", "Mars", "Venus", "Jupiter"], "easy"),
  q("What is the currency of Japan?", ["Yen", "Won", "Yuan", "Ringgit"], "easy"),

  q("What is the study of earthquakes called?", ["Seismology", "Geology", "Volcanology", "Meteorology"], "medium"),
  q("Which gas makes up roughly 78% of Earth's atmosphere?", ["Nitrogen", "Oxygen", "Carbon dioxide", "Argon"], "medium", "Oxygen is a distant second at about 21%."),
  q("How many strings does a standard violin have?", ["4", "5", "6", "7"], "medium"),
  q("What is a group of crows called?", ["A murder", "A parliament", "A gaggle", "A pod"], "medium"),
  q("Which blood type is the universal donor for red cells?", ["O negative", "AB positive", "A positive", "B negative"], "medium"),
  q("What does the Richter scale measure?", ["Earthquake magnitude", "Wind speed", "Rainfall", "Sound intensity"], "medium"),
  q("In Morse code, three dots followed by three dashes and three dots spells what?", ["SOS", "HELP", "MAYDAY", "SEND"], "medium"),
  q("Which vitamin is produced when skin is exposed to sunlight?", ["Vitamin D", "Vitamin C", "Vitamin A", "Vitamin B12"], "medium"),
  q("What is the hardest naturally occurring substance on Earth?", ["Diamond", "Quartz", "Titanium", "Obsidian"], "medium"),
  q("How many keys does a standard full-size piano have?", ["88", "76", "92", "61"], "medium"),

  q("What is the collective term for a group of jellyfish?", ["A smack", "A bloom", "A cluster", "A drift"], "hard", "'Bloom' also gets used, but 'smack' is the classic collective noun."),
  q("Which unit measures the loudness of sound?", ["Decibel", "Hertz", "Watt", "Lumen"], "hard", "Hertz measures frequency, not loudness."),
  q("What is the term for a word that reads the same backwards?", ["Palindrome", "Anagram", "Homonym", "Acronym"], "hard"),
  q("The Beaufort scale describes what?", ["Wind force", "Wave height", "Cloud density", "Air pressure"], "hard"),
  q("What does the acronym LASER stand for?", ["Light Amplification by Stimulated Emission of Radiation", "Linear Amplified Signal Emission Ray", "Light Activated Sequential Energy Release", "Low Amplitude Stimulated Electron Ray"], "hard"),
  q("Which is the only metal that is liquid at room temperature?", ["Mercury", "Gallium", "Caesium", "Bromine"], "hard", "Gallium melts at 30°C — close, but solid in a normal room. Bromine is a liquid but not a metal."),
  q("What is the fear of long words humorously named?", ["Hippopotomonstrosesquippedaliophobia", "Logophobia", "Verbophobia", "Lexiphobia"], "hard"),
  q("A 'baker's dozen' equals how many?", ["13", "12", "14", "10"], "hard"),
  q("What is the name for the dot over a lowercase 'i'?", ["Tittle", "Serif", "Cedilla", "Diacritic"], "hard"),
  q("Which spice, by weight, is the most expensive in the world?", ["Saffron", "Vanilla", "Cardamom", "Cinnamon"], "hard")
],

/* ── Science & nature ───────────────────────────────────────── */
science: [
  q("What is the chemical symbol for water?", ["H₂O", "CO₂", "O₂", "NaCl"], "easy"),
  q("How many legs does an insect have?", ["6", "8", "4", "10"], "easy"),
  q("What force keeps us on the ground?", ["Gravity", "Magnetism", "Friction", "Inertia"], "easy"),
  q("Which organ pumps blood around the body?", ["Heart", "Lungs", "Liver", "Kidney"], "easy"),
  q("What do plants absorb from the air for photosynthesis?", ["Carbon dioxide", "Oxygen", "Nitrogen", "Hydrogen"], "easy"),
  q("Which planet is closest to the Sun?", ["Mercury", "Venus", "Earth", "Mars"], "easy"),
  q("What is the largest mammal on Earth?", ["Blue whale", "African elephant", "Giraffe", "Orca"], "easy"),
  q("At what temperature does water boil at sea level in Celsius?", ["100°C", "90°C", "80°C", "120°C"], "easy"),
  q("What do bees collect to make honey?", ["Nectar", "Pollen", "Sap", "Dew"], "easy", "They collect pollen too, but honey is made from nectar."),
  q("Which part of the plant conducts photosynthesis?", ["Leaf", "Root", "Stem", "Flower"], "easy"),

  q("What is the powerhouse of the cell?", ["Mitochondria", "Nucleus", "Ribosome", "Golgi apparatus"], "medium"),
  q("How many bones are in the adult human body?", ["206", "186", "232", "154"], "medium", "Babies start with about 270; many fuse."),
  q("What is the speed of light in a vacuum, roughly?", ["300,000 km/s", "300,000 m/s", "3,000 km/s", "30,000 km/s"], "medium"),
  q("Which scientist proposed the three laws of motion?", ["Isaac Newton", "Albert Einstein", "Galileo Galilei", "Nikola Tesla"], "medium"),
  q("What type of rock is formed from cooled lava or magma?", ["Igneous", "Sedimentary", "Metamorphic", "Composite"], "medium"),
  q("Which gas do plants release during photosynthesis?", ["Oxygen", "Carbon dioxide", "Methane", "Nitrogen"], "medium"),
  q("What is the pH of a neutral solution?", ["7", "0", "14", "1"], "medium"),
  q("Which planet has the most moons discovered to date?", ["Saturn", "Jupiter", "Uranus", "Neptune"], "medium", "Saturn overtook Jupiter after a large batch of confirmations in 2023."),
  q("What blood cells fight infection?", ["White blood cells", "Red blood cells", "Platelets", "Plasma cells"], "medium"),
  q("What is the process by which a liquid becomes a gas?", ["Evaporation", "Condensation", "Sublimation", "Precipitation"], "medium"),

  q("What is the most abundant element in the universe?", ["Hydrogen", "Helium", "Oxygen", "Carbon"], "hard"),
  q("Which subatomic particle carries a negative charge?", ["Electron", "Proton", "Neutron", "Positron"], "hard"),
  q("What is the name of the boundary around a black hole beyond which nothing escapes?", ["Event horizon", "Singularity", "Photon sphere", "Accretion disc"], "hard"),
  q("Which law states that energy cannot be created or destroyed?", ["First law of thermodynamics", "Second law of thermodynamics", "Newton's third law", "Boyle's law"], "hard"),
  q("What is the study of fungi called?", ["Mycology", "Botany", "Entomology", "Virology"], "hard"),
  q("Which element has the atomic number 1?", ["Hydrogen", "Helium", "Lithium", "Carbon"], "hard"),
  q("What is the term for animals that are active at dusk and dawn?", ["Crepuscular", "Nocturnal", "Diurnal", "Vespertine"], "hard"),
  q("DNA is a double helix made of how many base types?", ["4", "2", "6", "8"], "hard", "Adenine, thymine, cytosine and guanine."),
  q("What does an anemometer measure?", ["Wind speed", "Air pressure", "Humidity", "Rainfall"], "hard"),
  q("Which particle was confirmed at CERN in 2012?", ["Higgs boson", "Neutrino", "Graviton", "Tau lepton"], "hard")
],

/* ── Geography (generators add much more) ───────────────────── */
geography: [
  q("Which is the largest ocean on Earth?", ["Pacific", "Atlantic", "Indian", "Arctic"], "easy"),
  q("What is the longest river in South America?", ["Amazon", "Paraná", "Orinoco", "Magdalena"], "easy"),
  q("Which continent is the Sahara Desert in?", ["Africa", "Asia", "Australia", "South America"], "easy"),
  q("Mount Everest sits on the border of Nepal and which country?", ["China", "India", "Bhutan", "Pakistan"], "easy"),
  q("Which country is shaped like a boot?", ["Italy", "Portugal", "Greece", "Croatia"], "easy"),
  q("How many continents are there?", ["7", "5", "6", "8"], "easy"),

  q("Which is the largest country by land area?", ["Russia", "Canada", "China", "United States"], "medium"),
  q("What is the smallest country in the world?", ["Vatican City", "Monaco", "San Marino", "Liechtenstein"], "medium"),
  q("Which sea is the saltiest large body of water commonly named?", ["Dead Sea", "Red Sea", "Caspian Sea", "Black Sea"], "medium"),
  q("Which mountain range separates Europe from Asia?", ["Urals", "Alps", "Caucasus", "Carpathians"], "medium"),
  q("Which African country has the largest population?", ["Nigeria", "Ethiopia", "Egypt", "South Africa"], "medium"),
  q("What is the deepest point in the ocean?", ["Mariana Trench", "Puerto Rico Trench", "Java Trench", "Tonga Trench"], "medium"),
  q("Which strait separates Europe and Africa at their closest point?", ["Strait of Gibraltar", "Bosphorus", "Strait of Hormuz", "Bering Strait"], "medium"),

  q("Which country has the most time zones?", ["France", "Russia", "United States", "China"], "hard", "Counting overseas territories, France spans 12."),
  q("Lake Baikal, the world's deepest lake, is in which country?", ["Russia", "Mongolia", "Kazakhstan", "China"], "hard"),
  q("Which two countries share the longest international border?", ["Canada and the USA", "Russia and China", "Chile and Argentina", "India and Bangladesh"], "hard"),
  q("What is the driest non-polar desert on Earth?", ["Atacama", "Sahara", "Gobi", "Kalahari"], "hard"),
  q("Which country is entirely surrounded by South Africa?", ["Lesotho", "Eswatini", "Botswana", "Namibia"], "hard"),
  q("Angel Falls, the world's tallest waterfall, is in which country?", ["Venezuela", "Brazil", "Colombia", "Guyana"], "hard"),
  q("Which line of latitude is at 23.5° north?", ["Tropic of Cancer", "Tropic of Capricorn", "Arctic Circle", "Equator"], "hard")
],

/* ── History ────────────────────────────────────────────────── */
history: [
  q("In which year did World War II end?", ["1945", "1944", "1946", "1939"], "easy"),
  q("Who was the first President of the United States?", ["George Washington", "Thomas Jefferson", "Abraham Lincoln", "John Adams"], "easy"),
  q("The Great Pyramid of Giza was built in which country?", ["Egypt", "Mexico", "Greece", "Iraq"], "easy"),
  q("Who was the British Prime Minister for most of World War II?", ["Winston Churchill", "Neville Chamberlain", "Clement Attlee", "Anthony Eden"], "easy"),
  q("The Titanic sank in which year?", ["1912", "1905", "1920", "1898"], "easy"),
  q("Which empire built the Colosseum?", ["Roman", "Greek", "Ottoman", "Persian"], "easy"),
  q("Who led India's non-violent independence movement?", ["Mahatma Gandhi", "Jawaharlal Nehru", "Subhas Chandra Bose", "B. R. Ambedkar"], "easy"),

  q("In which year did the Berlin Wall fall?", ["1989", "1991", "1987", "1993"], "medium"),
  q("Who was the first person to walk on the Moon?", ["Neil Armstrong", "Buzz Aldrin", "Yuri Gagarin", "Michael Collins"], "medium"),
  q("The French Revolution began in which year?", ["1789", "1776", "1799", "1804"], "medium"),
  q("Which civilisation built Machu Picchu?", ["Inca", "Maya", "Aztec", "Olmec"], "medium"),
  q("Who wrote the Communist Manifesto with Friedrich Engels?", ["Karl Marx", "Vladimir Lenin", "Leon Trotsky", "Joseph Stalin"], "medium"),
  q("The Magna Carta was sealed in which year?", ["1215", "1066", "1314", "1415"], "medium"),
  q("Which country gifted the Statue of Liberty to the United States?", ["France", "Britain", "Spain", "Italy"], "medium"),
  q("Cleopatra was the last active ruler of which kingdom?", ["Ptolemaic Egypt", "Assyria", "Persia", "Carthage"], "medium"),

  q("The Treaty of Versailles was signed in which year?", ["1919", "1918", "1920", "1921"], "hard"),
  q("Who was the longest-reigning British monarch?", ["Elizabeth II", "Victoria", "George III", "Henry VIII"], "hard", "70 years and 214 days, passing Victoria in 2015."),
  q("The Hundred Years' War was fought between England and which country?", ["France", "Spain", "Scotland", "Netherlands"], "hard", "It actually ran 116 years."),
  q("Which ancient city was destroyed by Vesuvius in AD 79?", ["Pompeii", "Carthage", "Troy", "Ephesus"], "hard"),
  q("Who was the first female Prime Minister of the United Kingdom?", ["Margaret Thatcher", "Theresa May", "Liz Truss", "Barbara Castle"], "hard"),
  q("The Rosetta Stone was key to deciphering which writing system?", ["Egyptian hieroglyphs", "Cuneiform", "Linear B", "Mayan glyphs"], "hard"),
  q("Which war ended with the Treaty of Ghent in 1814?", ["The War of 1812", "The American Revolution", "The Napoleonic Wars", "The Crimean War"], "hard"),
  q("Who was the Byzantine emperor who codified Roman law in the 6th century?", ["Justinian I", "Constantine I", "Heraclius", "Basil II"], "hard")
],

/* ── Mathematics (generators supply the volume) ─────────────── */
math: [
  q("What is the value of pi to two decimal places?", ["3.14", "3.41", "3.12", "3.16"], "easy"),
  q("How many degrees are in a right angle?", ["90", "45", "180", "360"], "easy"),
  q("What is 15% of 200?", ["30", "25", "35", "20"], "easy", "15% of 200 = 15/100 × 200 = 30."),
  q("How many sides does a triangle have?", ["3", "4", "5", "6"], "easy"),

  q("What is the square root of 144?", ["12", "14", "11", "16"], "medium", "12 × 12 = 144."),
  q("A number divisible only by 1 and itself is called what?", ["Prime", "Composite", "Rational", "Perfect"], "medium"),
  q("What do the angles of any triangle add up to?", ["180°", "360°", "90°", "270°"], "medium"),
  q("What is 7 factorial (7!)?", ["5,040", "720", "40,320", "2,520"], "medium", "7! = 7 × 6 × 5 × 4 × 3 × 2 × 1 = 5,040."),
  q("In a right triangle, which theorem relates the three sides?", ["Pythagorean theorem", "Fermat's theorem", "Euler's theorem", "Thales' theorem"], "medium"),

  q("What is the value of e to two decimal places?", ["2.72", "2.61", "3.14", "1.62"], "hard"),
  q("What is the only even prime number?", ["2", "0", "4", "1"], "hard"),
  q("Which number is known as the golden ratio, roughly?", ["1.618", "1.414", "2.718", "3.142"], "hard"),
  q("What is the sum of the interior angles of a hexagon?", ["720°", "540°", "900°", "640°"], "hard", "(n − 2) × 180 = 4 × 180."),
  q("A googol is 10 raised to what power?", ["100", "10", "1,000", "50"], "hard")
],

/* ── Tech & computing ───────────────────────────────────────── */
tech: [
  q("What does 'CPU' stand for?", ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Processing Unit"], "easy"),
  q("Which company makes the iPhone?", ["Apple", "Samsung", "Google", "Sony"], "easy"),
  q("What does 'HTTP' begin most web addresses to indicate?", ["Hypertext Transfer Protocol", "High Transfer Text Protocol", "Hyperlink Transit Process", "Host Transfer Text Path"], "easy"),
  q("How many bits are in a byte?", ["8", "4", "16", "32"], "easy"),
  q("What does 'RAM' stand for?", ["Random Access Memory", "Read Access Memory", "Rapid Active Memory", "Runtime Allocated Memory"], "easy"),
  q("Which symbol starts a hashtag?", ["#", "@", "&", "%"], "easy"),

  q("Who co-founded Microsoft with Bill Gates?", ["Paul Allen", "Steve Ballmer", "Steve Wozniak", "Larry Ellison"], "medium"),
  q("What language is primarily used to style web pages?", ["CSS", "HTML", "JavaScript", "Python"], "medium"),
  q("What does 'VPN' stand for?", ["Virtual Private Network", "Verified Public Node", "Variable Packet Network", "Virtual Proxy Node"], "medium"),
  q("Which company developed the Android operating system before Google bought it?", ["Android Inc.", "Motorola", "HTC", "Nokia"], "medium"),
  q("In binary, what is the decimal number 8?", ["1000", "1100", "0110", "1010"], "medium"),
  q("What does 'open source' mean for software?", ["The source code is publicly available", "It is always free of charge", "It has no licence", "It runs on any device"], "medium"),
  q("Which protocol translates domain names into IP addresses?", ["DNS", "FTP", "SMTP", "TCP"], "medium"),

  q("What year was the first iPhone released?", ["2007", "2005", "2008", "2010"], "hard"),
  q("Who is credited with writing the first computer algorithm?", ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Charles Babbage"], "hard"),
  q("What does 'SQL' stand for?", ["Structured Query Language", "Sequential Query Logic", "Standard Question Language", "System Query Layer"], "hard"),
  q("Which sorting algorithm has an average time complexity of O(n log n) and is named after a partitioning strategy?", ["Quicksort", "Bubble sort", "Insertion sort", "Selection sort"], "hard"),
  q("What was the name of the first widely used web browser with a graphical interface?", ["Mosaic", "Netscape", "Lynx", "Opera"], "hard"),
  q("In networking, what does 'IP' stand for?", ["Internet Protocol", "Internal Path", "Interface Port", "Indexed Packet"], "hard"),
  q("Which programming language was created by Guido van Rossum?", ["Python", "Ruby", "Perl", "Go"], "hard"),
  q("What is the maximum value of an unsigned 8-bit integer?", ["255", "256", "127", "128"], "hard")
],

/* ── Arts & literature ──────────────────────────────────────── */
arts: [
  q("Who painted the Mona Lisa?", ["Leonardo da Vinci", "Michelangelo", "Raphael", "Vincent van Gogh"], "easy"),
  q("Who wrote 'Romeo and Juliet'?", ["William Shakespeare", "Charles Dickens", "Jane Austen", "Christopher Marlowe"], "easy"),
  q("Which artist cut off part of his own ear?", ["Vincent van Gogh", "Pablo Picasso", "Claude Monet", "Salvador Dalí"], "easy"),
  q("'Harry Potter' was written by whom?", ["J. K. Rowling", "Philip Pullman", "Roald Dahl", "C. S. Lewis"], "easy"),
  q("What are the three primary colours in painting?", ["Red, yellow, blue", "Red, green, blue", "Cyan, magenta, yellow", "Orange, green, purple"], "easy"),
  q("Who wrote 'The Old Man and the Sea'?", ["Ernest Hemingway", "John Steinbeck", "F. Scott Fitzgerald", "William Faulkner"], "easy"),

  q("Which novel opens with 'Call me Ishmael'?", ["Moby-Dick", "Great Expectations", "Treasure Island", "The Odyssey"], "medium"),
  q("Who sculpted 'David'?", ["Michelangelo", "Donatello", "Bernini", "Rodin"], "medium"),
  q("Which art movement is Salvador Dalí associated with?", ["Surrealism", "Cubism", "Impressionism", "Fauvism"], "medium"),
  q("Who wrote 'Pride and Prejudice'?", ["Jane Austen", "Emily Brontë", "George Eliot", "Elizabeth Gaskell"], "medium"),
  q("'The Starry Night' hangs in which city's Museum of Modern Art?", ["New York", "Paris", "Amsterdam", "London"], "medium"),
  q("Which Greek poet is credited with the Iliad and the Odyssey?", ["Homer", "Virgil", "Sophocles", "Ovid"], "medium"),
  q("Who wrote '1984'?", ["George Orwell", "Aldous Huxley", "Ray Bradbury", "H. G. Wells"], "medium"),

  q("Who painted 'Guernica'?", ["Pablo Picasso", "Joan Miró", "Diego Rivera", "Francisco Goya"], "hard"),
  q("Which Russian author wrote 'Crime and Punishment'?", ["Fyodor Dostoevsky", "Leo Tolstoy", "Anton Chekhov", "Ivan Turgenev"], "hard"),
  q("What is the term for a 14-line poem with a set rhyme scheme?", ["Sonnet", "Ode", "Elegy", "Villanelle"], "hard"),
  q("Who wrote 'One Hundred Years of Solitude'?", ["Gabriel García Márquez", "Jorge Luis Borges", "Mario Vargas Llosa", "Isabel Allende"], "hard"),
  q("Which movement did Claude Monet help found?", ["Impressionism", "Expressionism", "Romanticism", "Realism"], "hard", "Named after his painting 'Impression, Sunrise'."),
  q("In Greek myth, who was the muse of epic poetry?", ["Calliope", "Erato", "Thalia", "Clio"], "hard"),
  q("Who wrote 'Things Fall Apart'?", ["Chinua Achebe", "Wole Soyinka", "Ngũgĩ wa Thiong'o", "Ben Okri"], "hard"),
  q("Which ceiling did Michelangelo paint between 1508 and 1512?", ["The Sistine Chapel", "St Peter's Basilica", "The Pantheon", "Florence Cathedral"], "hard")
],

/* ── Film, TV & music ───────────────────────────────────────── */
screen: [
  q("Which film features the line 'May the Force be with you'?", ["Star Wars", "Star Trek", "Dune", "Blade Runner"], "easy"),
  q("How many members were in The Beatles?", ["4", "3", "5", "6"], "easy"),
  q("Which animated film features a snowman named Olaf?", ["Frozen", "Moana", "Tangled", "Encanto"], "easy"),
  q("Who is known as the 'King of Pop'?", ["Michael Jackson", "Elvis Presley", "Prince", "James Brown"], "easy"),
  q("In 'The Lion King', what is the name of the lion cub?", ["Simba", "Nala", "Mufasa", "Kovu"], "easy"),
  q("Which instrument has 88 keys and is played with both hands?", ["Piano", "Organ", "Harpsichord", "Accordion"], "easy"),

  q("Who directed 'Jaws' and 'E.T.'?", ["Steven Spielberg", "George Lucas", "Martin Scorsese", "Ridley Scott"], "medium"),
  q("Which band released the album 'The Dark Side of the Moon'?", ["Pink Floyd", "Led Zeppelin", "The Who", "Queen"], "medium"),
  q("Which film won the Academy Award for Best Picture in 2020, becoming the first non-English winner?", ["Parasite", "Roma", "Nomadland", "Moonlight"], "medium"),
  q("Who played Jack in 'Titanic'?", ["Leonardo DiCaprio", "Brad Pitt", "Matt Damon", "Johnny Depp"], "medium"),
  q("Which TV series is set in the fictional town of Hawkins, Indiana?", ["Stranger Things", "Riverdale", "Twin Peaks", "Dark"], "medium"),
  q("How many strings does a standard bass guitar have?", ["4", "6", "5", "7"], "medium"),
  q("Which composer wrote the 'Ninth Symphony' while deaf?", ["Ludwig van Beethoven", "Wolfgang Amadeus Mozart", "Johann Sebastian Bach", "Franz Schubert"], "medium"),

  q("Which film holds the record for most Academy Award wins, tied at 11 with two others?", ["Ben-Hur", "Gone with the Wind", "The Godfather", "Casablanca"], "hard", "Ben-Hur, Titanic and The Return of the King each won 11."),
  q("Who directed 'Pulp Fiction'?", ["Quentin Tarantino", "Coen Brothers", "David Fincher", "Paul Thomas Anderson"], "hard"),
  q("Which artist released the album 'Thriller' in 1982?", ["Michael Jackson", "Prince", "Lionel Richie", "Stevie Wonder"], "hard"),
  q("What is the highest female singing voice type?", ["Soprano", "Mezzo-soprano", "Alto", "Contralto"], "hard"),
  q("Which director made 'Seven Samurai'?", ["Akira Kurosawa", "Yasujirō Ozu", "Hayao Miyazaki", "Kenji Mizoguchi"], "hard"),
  q("In music theory, how many semitones are in an octave?", ["12", "8", "10", "7"], "hard"),
  q("Which sitcom is set at Paddy's Pub in Philadelphia?", ["It's Always Sunny in Philadelphia", "Cheers", "How I Met Your Mother", "Brooklyn Nine-Nine"], "hard"),
  q("Who composed the score for 'Star Wars'?", ["John Williams", "Hans Zimmer", "Ennio Morricone", "Danny Elfman"], "hard")
],

/* ── Sports ─────────────────────────────────────────────────── */
sports: [
  q("How many rings are on the Olympic flag?", ["5", "4", "6", "7"], "easy"),
  q("In tennis, what is a score of zero called?", ["Love", "Nil", "Duck", "Blank"], "easy"),
  q("How many players are on a basketball team on court?", ["5", "6", "7", "4"], "easy"),
  q("Which sport uses a shuttlecock?", ["Badminton", "Squash", "Table tennis", "Tennis"], "easy"),
  q("How often are the Summer Olympic Games held?", ["Every 4 years", "Every 2 years", "Every 3 years", "Every 5 years"], "easy"),
  q("In football, how many points is a standard goal worth?", ["1", "2", "3", "6"], "easy"),

  q("Which country has won the most FIFA World Cups?", ["Brazil", "Germany", "Italy", "Argentina"], "medium", "Five titles: 1958, 1962, 1970, 1994 and 2002."),
  q("How many holes are played in a standard round of golf?", ["18", "9", "24", "16"], "medium"),
  q("Which athlete holds the men's 100m world record?", ["Usain Bolt", "Tyson Gay", "Yohan Blake", "Justin Gatlin"], "medium", "9.58 seconds, set in Berlin in 2009."),
  q("In cricket, how many players are on a team?", ["11", "10", "9", "12"], "medium"),
  q("Which Grand Slam tennis tournament is played on clay?", ["French Open", "Wimbledon", "US Open", "Australian Open"], "medium"),
  q("What is the maximum break in snooker?", ["147", "155", "180", "120"], "medium"),
  q("Which country hosts the Tour de France finish on the Champs-Élysées?", ["France", "Belgium", "Switzerland", "Italy"], "medium"),

  q("How many points is a touchdown worth in American football?", ["6", "7", "3", "5"], "hard", "Six, plus the conversion attempt."),
  q("Which boxer was known as 'The Greatest'?", ["Muhammad Ali", "Mike Tyson", "Joe Frazier", "Sugar Ray Robinson"], "hard"),
  q("In Formula 1, what flag signals the end of a race?", ["Chequered", "Yellow", "Red", "Black"], "hard"),
  q("Which nation invented the sport of judo?", ["Japan", "China", "Korea", "Brazil"], "hard"),
  q("How long is an Olympic swimming pool?", ["50 metres", "25 metres", "100 metres", "33 metres"], "hard"),
  q("Which team sport is played on ice with a puck?", ["Ice hockey", "Curling", "Bandy", "Broomball"], "hard"),
  q("In rugby union, how many players are on each side?", ["15", "13", "11", "7"], "hard", "Rugby league uses 13; sevens uses 7.")
],

/* ── Language & words ───────────────────────────────────────── */
words: [
  q("What is the opposite of 'ancient'?", ["Modern", "Old", "Antique", "Historic"], "easy"),
  q("How many letters are in the English alphabet?", ["26", "24", "28", "25"], "easy"),
  q("Which word is a synonym for 'happy'?", ["Joyful", "Weary", "Anxious", "Sullen"], "easy"),
  q("What is the plural of 'child'?", ["Children", "Childs", "Childes", "Childrens"], "easy"),
  q("Which of these is a vowel?", ["E", "T", "R", "K"], "easy"),
  q("What punctuation mark ends a question?", ["Question mark", "Full stop", "Comma", "Colon"], "easy"),

  q("What does the prefix 'bi-' mean?", ["Two", "Three", "Half", "Against"], "medium"),
  q("Which word means 'a word that imitates a sound'?", ["Onomatopoeia", "Alliteration", "Metaphor", "Hyperbole"], "medium"),
  q("What is the past tense of 'go'?", ["Went", "Goed", "Gone", "Going"], "medium"),
  q("A comparison using 'like' or 'as' is called what?", ["Simile", "Metaphor", "Analogy", "Allegory"], "medium"),
  q("What is the plural of 'cactus'?", ["Cacti", "Cactuses only", "Cactae", "Cactus"], "medium", "'Cactuses' is also accepted, but 'cacti' is the Latin plural."),
  q("Which language has the most native speakers worldwide?", ["Mandarin Chinese", "English", "Spanish", "Hindi"], "medium"),
  q("What does 'et cetera' mean?", ["And the rest", "For example", "That is", "In place of"], "medium"),

  q("What is a word formed by rearranging the letters of another called?", ["Anagram", "Palindrome", "Acronym", "Homophone"], "hard"),
  q("Which language is the origin of the word 'kindergarten'?", ["German", "Dutch", "Swedish", "Danish"], "hard"),
  q("What is the longest word in most English dictionaries?", ["Pneumonoultramicroscopicsilicovolcanoconiosis", "Antidisestablishmentarianism", "Floccinaucinihilipilification", "Supercalifragilisticexpialidocious"], "hard"),
  q("What is the term for words that sound alike but differ in meaning?", ["Homophones", "Synonyms", "Antonyms", "Cognates"], "hard"),
  q("Which alphabet does Russian use?", ["Cyrillic", "Latin", "Greek", "Glagolitic"], "hard"),
  q("What is a 'portmanteau' word?", ["A blend of two words", "A borrowed foreign word", "A shortened word", "A repeated word"], "hard", "'Brunch' from breakfast and lunch."),
  q("Which figure of speech gives human traits to non-human things?", ["Personification", "Metonymy", "Synecdoche", "Litotes"], "hard")
]

};
