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
    { q: 'In what year did Columbus first reach the Americas?', year: 1492 }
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
  // Kate and Malachy: "draft" only shows in practice. Move it into "qs", with the real answers, to put a round in the quiz.
  { id: 'kate', icon: '💬', name: 'The Kate Hughes Round', blurb: 'What did Kate say?', qs: [], draft: [
    { q: 'What’s the best Christmas present Kate ever got?', o: ['Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Answer 5', 'Answer 6'] },
    { q: 'What would Kate do with £1 million?', o: ['Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Answer 5', 'Answer 6'] },
    { q: 'How much does Kate think a turkey costs?', price: 20, n: 'A stand-in answer for now.' },
    { q: 'What year does Kate think Granda was born?', year: 1950, n: 'A stand-in answer for now.' },
    { q: 'What does Kate want to be when she grows up?', o: ['Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Answer 5', 'Answer 6'] },
    { q: 'What’s the naughtiest thing Kate has ever done?', o: ['Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Answer 5', 'Answer 6'] }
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
    { q: 'What’s the best Christmas present Granda ever got?', o: ['Two bean tins on strings, to walk on', 'A wooden lorry made out of old crates', 'An orange and a bag of sweets', 'A second-hand bike with no brakes', 'A real leather football', 'A penknife and a ball of string'] },
    { q: 'What would Granda do with £1 million?', o: ['Go away on the Concorde', 'Share it out with the family', 'Buy a big farm of land', 'Put it in the bank', 'Go on a long cruise', 'Buy a brand new car'], n: 'He might be waiting a while. It stopped flying in 2003.' },
    { q: 'How much does Granda think a turkey costs per lb?', price: 2 },
    { q: 'What year does Granda think Kate was born?', year: 2021, n: 'Kate is actually 8.' },
    { q: 'What does Granda want to be when he grows up?', o: ['Nothing, he’s as happy as Larry', 'Twenty-one again', 'A Tyrone footballer', 'A farmer with plenty of land', 'A millionaire', 'He says he’ll never grow up'] },
    { q: 'What’s the naughtiest thing Granda has ever done?', o: ['Left a nosy workmate an envelope of poo', 'Took the tractor out without asking', 'Skipped Mass to go to a match', 'Let the neighbour’s cattle out', 'Put salt in the sugar bowl at work', 'Hid a dead fish in the boss’s car'], n: 'The workmate kept going through everyone’s paperwork. He never opened another envelope.' }
  ] }
];
