// THE QUIZ. Eight rounds of six, with six options each. In each question the FIRST option is the right
// answer; the page shuffles them. "n" is an optional note shown with the answer.
// "img" is an optional picture. A round with no questions yet is skipped. "Where am I?" needs a picture, the
// place name and its position; more places can be added on the setup screen.
// The art round: give each painting its "room" instead of options, and five wrong
// rooms are picked at random from this list each time a quiz is opened.
const ROOMS = ['Kitchen', 'Utility room', 'Dining room', 'Living room', 'Pool room', 'Blue room', 'Gareth’s room', 'Bedroom hallway', 'Back living room', 'Miley suite', 'Granda’s room', 'Yellow room', 'Back kitchen', 'Bathroom', 'Granda’s bathroom'];
// The music round works the same way: "song" is the answer, and the wrong ones come
// from this list. The clips are recorded on the setup screen and stay on that laptop.
const SONGS = ['All I Want for Christmas Is You', 'Last Christmas', 'Fairytale of New York', 'Merry Xmas Everybody', 'Driving Home for Christmas', 'I Wish It Could Be Christmas Everyday', 'Step Into Christmas', 'Stay Another Day', 'Do They Know It’s Christmas?', 'Merry Christmas Everyone', 'Wonderful Christmastime', 'Rockin’ Around the Christmas Tree', 'Jingle Bell Rock', 'Feliz Navidad'];
const QUIZ = [
  { id: 'history', icon: '📜', name: 'History', blurb: 'Type the year on your phone. Closest gets 300 points, second 200, third 100.', kind: 'year', qs: [
    { q: 'In what year did the first iPhone go on sale?', year: 2007 },
    { q: 'In what year did William Shakespeare die?', year: 1616, n: 'He was 52.' },
    { q: 'In what year did the Berlin Wall fall?', year: 1989 },
    { q: 'In what year did Mount Vesuvius bury Pompeii?', year: 79, n: 'AD 79.' },
    { q: 'In what year was the Statue of Liberty unveiled in New York?', year: 1886, n: 'It was a gift from France.' },
    { q: 'In what year did Arthur Guinness start brewing at St James’s Gate in Dublin?', year: 1759, n: 'He signed a 9,000-year lease. The year is on the Guinness label.' }
  ] },
  { id: 'eskragh', icon: '🖼️', name: 'The Eskragh Art Round', blurb: 'You’ll see a picture from the walls of the house. Which room is it in?', qs: [
    { q: 'Which room is this picture in?', room: 'Bathroom', img: 'art/1.jpg' },
    { q: 'Which room is this picture in?', room: 'Blue room', img: 'art/2.jpg' },
    { q: 'Which room is this picture in?', room: 'Back kitchen', img: 'art/3.jpg' },
    { q: 'Which room is this picture in?', room: 'Utility room', img: 'art/4.jpg' },
    { q: 'Which room is this picture in?', room: 'Gareth’s room', img: 'art/5.jpg' },
    { q: 'Which room is this picture in?', room: 'Miley suite', img: 'art/6.jpg' }
  ] },
  { id: 'geography', icon: '🌍', name: 'Geography', blurb: 'Three pins on a world map, where closest gets 300 points, second 200, third 100. In between, three quick questions for 100 each.', qs: [
    { q: 'Where is Machu Picchu?', name: 'Machu Picchu, Peru', at: [-13.1631, -72.545], kind: 'world' },
    { q: 'What is the largest desert in the world?', o: ['Antarctica', 'Sahara', 'Arabian Desert', 'Gobi', 'Kalahari', 'Atacama'], n: 'A desert is anywhere with very little rain or snow. The Sahara is the largest hot one.' },
    { q: 'Where is Timbuktu?', name: 'Timbuktu, Mali', at: [16.7666, -3.0026], kind: 'world' },
    { q: 'Counting overseas territories, which country has the most time zones?', o: ['France', 'Russia', 'United States', 'China', 'United Kingdom', 'Canada'], n: 'France has 12, thanks to its islands around the world. China has just one.' },
    { q: 'Where is Latvia?', name: 'Latvia', at: [56.88, 24.6], kind: 'world' },
    { q: 'Which Irish county borders the most other counties?', o: ['Tipperary', 'Offaly', 'Meath', 'Galway', 'Cork', 'Tyrone'], n: 'It touches eight: Galway, Offaly, Laois, Kilkenny, Waterford, Cork, Limerick and Clare.' }
  ] },
  { id: 'kate', icon: '💬', name: 'The Kate Hughes Round', blurb: 'What did Kate say?', qs: [
    { q: 'What’s the best Christmas present Kate ever got?', o: ['Squishies', 'A slime kit', 'A Barbie Dreamhouse', 'A trampoline', 'Roller skates', 'A Nintendo Switch'] },
    { q: 'What would Kate do with £1 million?', o: ['Buy a phone, iPad, computer and PS5', 'Buy a house with a swimming pool', 'Go to Disneyland every week', 'Buy a pony and a big field', 'Buy a puppy and a kitten', 'Buy all the sweets in the shop'] },
    { q: 'How much does Kate think a turkey costs?', price: 200 },
    { q: 'What year does Kate think Granda was born?', year: 2026 },
    { q: 'What does Kate want to be when she grows up?', o: ['An art teacher in the Holy Trinity', 'A hairdresser with my own shop', 'A vet for dogs and horses', 'A famous YouTuber', 'A pop star', 'A footballer for Tyrone'] },
    { q: 'What’s the naughtiest thing Kate has ever done?', o: ['I hit Uncle Daryl', 'I cut my own hair', 'I drew all over the wall', 'I ate a whole selection box before breakfast', 'I opened a present early', 'I stayed up all night on the iPad'] }
  ] },
  { id: 'music', icon: '🎵', name: 'Music', blurb: 'You’ll hear the first second of a Christmas song. What is it?', qs: [
    { q: 'What’s the song?', song: 'All I Want for Christmas Is You', n: 'Mariah Carey, 1994.' },
    { q: 'What’s the song?', song: 'Last Christmas', n: 'Wham!, 1984.' },
    { q: 'What’s the song?', song: 'Fairytale of New York', n: 'The Pogues and Kirsty MacColl, 1987.' },
    { q: 'What’s the song?', song: 'Merry Xmas Everybody', n: 'Slade, 1973.' },
    { q: 'What’s the song?', song: 'Driving Home for Christmas', n: 'Chris Rea, 1986.' },
    { q: 'What’s the song?', song: 'I Wish It Could Be Christmas Everyday', secs: 2, n: 'Wizzard, 1973.' }
  ] },
  { id: 'where', icon: '📍', name: 'Where Am I?', blurb: 'Look at the TV, then drop your pin on the map. Closest gets 300 points, second 200, third 100.', kind: 'map', qs: [
    { q: 'Where am I?', name: 'Railway Road, Dungannon', at: [54.50147, -6.77232], img: 'places/1.jpg' },
    { q: 'Where am I?', name: 'Thomas Street, Dungannon', at: [54.50744, -6.76891], img: 'places/2.jpg' },
    { q: 'Where am I?', name: 'Ivybank Park, Donaghmore', at: [54.53234, -6.81033], img: 'places/3.jpg' },
    { q: 'Where am I?', name: 'Granville Estate, Granville', at: [54.48888, -6.80147], img: 'places/4.jpg' },
    { q: 'Where am I?', name: 'Circular Road, Dungannon', at: [54.50586, -6.76374], img: 'places/5.jpg' },
    { q: 'Where am I?', name: 'Ballysaggart Lough, Eglish Road', at: [54.49525, -6.78009], img: 'places/6.jpg' }
  ] },
  // The stills are added on the setup page and stay on that laptop. "clue" shows if there isn't one.
  { id: 'film', icon: '🎬', name: 'Film', blurb: 'Name the Christmas film from one picture. They get harder as you go.', qs: [
    { q: 'What’s the film?', film: 'Love Actually', clue: '❤️✈️🪧', o: ['Love Actually', 'The Holiday', 'A Christmas Prince', 'Last Christmas', 'Four Christmases', 'The Family Stone'], n: 'It came out in 2003.' },
    { q: 'What’s the film?', film: 'Home Alone 2', clue: '👦🗽🕊️', o: ['Home Alone 2', 'Elf', 'The Grinch', 'The Polar Express', 'The Muppet Christmas Carol', 'Home Alone'], n: 'It came out in 1992.' },
    { q: 'What’s the film?', film: 'Nativity!', clue: '🏫⭐🐑', o: ['Nativity!', 'Arthur Christmas', 'Get Santa', 'A Boy Called Christmas', 'The Holiday', 'Last Christmas'], n: 'It came out in 2009.' },
    { q: 'What’s the film?', film: 'Elf', clue: '🧝🍝🗽', o: ['Elf', 'Fred Claus', 'The Santa Clause', 'Arthur Christmas', 'The Grinch', 'Bad Santa'], n: 'It came out in 2003.' },
    { q: 'What’s the film?', film: 'Die Hard', clue: '🏢💥🎄', o: ['Die Hard', 'Scrooged', 'Christmas Vacation', 'Jingle All the Way', 'Violent Night', 'Red One'], n: 'It came out in 1988.' },
    { q: 'What’s the film?', film: 'The Grinch', clue: '💚🎁⛰️', o: ['The Grinch', 'The Polar Express', 'The Santa Clause', 'The Nightmare Before Christmas', 'The Muppet Christmas Carol', 'Arthur Christmas'], n: 'It came out in 2000.' }
  ] },
  { id: 'malachy', icon: '👴', name: 'The Malachy Hughes Round', blurb: 'What did Malachy say?', qs: [
    { q: 'What’s the best Christmas present Granda ever got?', o: ['2 tins of beans', 'A packet of cigarettes', 'Bushmills and ginger ale', 'An orange and a bag of sweets', 'A Kelgar lorry', 'A bike'], n: 'They had holes in them and string over your feet, so you could walk on them.' },
    { q: 'What would Granda do with £1 million?', o: ['Go away on the Concorde', 'Share it out', 'Buy some cigarettes', 'Go on a world cruise', 'Put it in the bank', 'Buy a new jeep'], n: 'He might be waiting a while. It stopped flying in 2003.' },
    { q: 'How much does Granda think a turkey costs?', price: 25 },
    { q: 'What year does Granda think Kate was born?', year: 2021 },
    { q: 'What does Granda want to be when he grows up?', o: ['I’m as happy as Larry', 'A farmer', 'A comedian', 'That’s a stupid question', 'No use in asking me that now', 'A barman'] },
    { q: 'What’s the naughtiest thing Granda has ever done?', o: ['Gave a nosy colleague an envelope of shit', 'Skipped Mass to go to the pub', 'Stole a horse', 'Put salt in the sugar bowl at school', 'Hid a dead fish in my friend’s car boot', 'Sold some empty gas canisters to a man I didn’t like'], n: 'The colleague kept going through everyone’s paperwork. He never opened another envelope.' }
  ] }
];
