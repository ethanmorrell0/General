// THE QUIZ. Eight rounds of six, with six options each. In each question the FIRST option is the right
// answer; the page shuffles them. "n" is an optional note shown with the answer.
// "img" is an optional picture. A round with no questions yet is skipped. "Where am I?" needs a picture, the
// place name and its position; more places can be added on the setup screen.
// The art round: give each painting its "room" instead of options, and five wrong
// rooms are picked at random from this list each time a quiz is opened.
const ROOMS = ['Kitchen', 'Back kitchen', 'Dining room', 'Living room', 'Pool room', 'Blue room', 'Gareth’s room', 'Bedroom hallway', 'Back living room', 'Miley suite', 'Granda’s room', 'Yellow room', 'Back door room', 'Bathroom', 'Granda’s bathroom'];
// The music round works the same way: "song" is the answer, and the wrong ones come
// from this list. The clips are recorded on the setup screen and stay on that laptop.
const SONGS = ['All I Want for Christmas Is You', 'Last Christmas', 'Fairytale of New York', 'Merry Xmas Everybody', 'Driving Home for Christmas', 'I Wish It Could Be Christmas Everyday', 'Step Into Christmas', 'Stay Another Day', 'Do They Know It’s Christmas?', 'Merry Christmas Everyone', 'Wonderful Christmastime', 'Rockin’ Around the Christmas Tree', 'Jingle Bell Rock', 'Feliz Navidad'];
const QUIZ = [
  { id: 'history', name: 'History', blurb: 'Type the year on your phone. Closest gets 300 points, second 200, third 100.', kind: 'year', qs: [
    { q: 'In what year did the first iPhone go on sale?', year: 2007 },
    { q: 'In what year did William Shakespeare die?', year: 1616, n: 'He was 52.' },
    { q: 'In what year did the Berlin Wall fall?', year: 1989 },
    { q: 'In what year did Mount Vesuvius bury Pompeii?', year: 79, n: 'AD 79.' },
    { q: 'In what year was the Statue of Liberty unveiled in New York?', year: 1886, n: 'It was a gift from France.' },
    { q: 'In what year did Columbus first reach the Americas?', year: 1492 }
  ] },
  { id: 'eskragh', name: 'The Eskragh Art Round', blurb: 'You’ll see a picture from the walls of the house. Which room is it in?', qs: [
    { q: 'Which room is this picture in?', room: 'Bathroom', img: 'art/1.jpg' },
    { q: 'Which room is this picture in?', room: 'Blue room', img: 'art/2.jpg' },
    { q: 'Which room is this picture in?', room: 'Back door room', img: 'art/3.jpg' },
    { q: 'Which room is this picture in?', room: 'Back kitchen', img: 'art/4.jpg' },
    { q: 'Which room is this picture in?', room: 'Gareth’s room', img: 'art/5.jpg' },
    { q: 'Which room is this picture in?', room: 'Miley suite', img: 'art/6.jpg' }
  ] },
  { id: 'geography', name: 'Geography', blurb: 'Drop three pins on a world map, where closest gets 300 points, second 200, third 100. Then three quick questions for 100 each.', qs: [
    { q: 'Where is Machu Picchu?', name: 'Machu Picchu, Peru', at: [-13.1631, -72.545], kind: 'world' },
    { q: 'Where is Timbuktu?', name: 'Timbuktu, Mali', at: [16.7666, -3.0026], kind: 'world' },
    { q: 'Where is Uluru, also called Ayers Rock?', name: 'Uluru, Australia', at: [-25.3444, 131.0369], kind: 'world' },
    { q: 'What is the largest desert in the world?', o: ['Antarctica', 'Sahara', 'Arabian Desert', 'Gobi', 'Kalahari', 'Atacama'], n: 'A desert is anywhere with very little rain or snow. The Sahara is the largest hot one.' },
    { q: 'Counting overseas territories, which country has the most time zones?', o: ['France', 'Russia', 'United States', 'China', 'United Kingdom', 'Canada'], n: 'France has 12, thanks to its islands around the world. China has just one.' },
    { q: 'Which US state is closest to Africa?', o: ['Maine', 'Florida', 'North Carolina', 'New York', 'Massachusetts', 'Virginia'], n: 'Maine sticks out much further east than Florida does.' }
  ] },
  { id: 'kate', name: 'The Kate Hughes Round', blurb: 'What did Kate say?', qs: [] },
  { id: 'music', name: 'Music', blurb: 'You’ll hear the first second of a Christmas song. What is it?', qs: [
    { q: 'What’s the song?', song: 'All I Want for Christmas Is You', n: 'Mariah Carey, 1994.' },
    { q: 'What’s the song?', song: 'Last Christmas', n: 'Wham!, 1984.' },
    { q: 'What’s the song?', song: 'Fairytale of New York', n: 'The Pogues and Kirsty MacColl, 1987.' },
    { q: 'What’s the song?', song: 'Merry Xmas Everybody', n: 'Slade, 1973.' },
    { q: 'What’s the song?', song: 'Driving Home for Christmas', n: 'Chris Rea, 1986.' },
    { q: 'What’s the song?', song: 'I Wish It Could Be Christmas Everyday', n: 'Wizzard, 1973.' }
  ] },
  { id: 'where', name: 'Where Am I?', blurb: 'Look at the TV, then drop your pin on the map. Closest gets 300 points, second 200, third 100.', kind: 'map', qs: [
    { q: 'Where am I?', name: 'Railway Road, Dungannon', at: [54.50147, -6.77232], img: 'places/1.jpg' },
    { q: 'Where am I?', name: 'Thomas Street, Dungannon', at: [54.50744, -6.76891], img: 'places/2.jpg' },
    { q: 'Where am I?', name: 'Ivybank Park, Donaghmore', at: [54.53234, -6.81033], img: 'places/3.jpg' },
    { q: 'Where am I?', name: 'Granville Estate, Granville', at: [54.48888, -6.80147], img: 'places/4.jpg' },
    { q: 'Where am I?', name: 'Circular Road, Dungannon', at: [54.50586, -6.76374], img: 'places/5.jpg' },
    { q: 'Where am I?', name: 'Ballysaggart Lough, Eglish Road', at: [54.49525, -6.78009], img: 'places/6.jpg' }
  ] },
  { id: 'sport', name: 'Sport', blurb: 'Up Tyrone.', qs: [
    { q: 'Who captained Tyrone to their first All-Ireland senior football title in 2003?', o: ['Peter Canavan', 'Brian Dooher', 'Seán Cavanagh', 'Owen Mulligan', 'Stephen O’Neill', 'Conor Gormley'] },
    { q: 'Coalisland’s Dennis Taylor won the 1985 World Snooker final on the last black. Who did he beat?', o: ['Steve Davis', 'Alex Higgins', 'Jimmy White', 'Stephen Hendry', 'Ray Reardon', 'Cliff Thorburn'], n: 'It finished 18 frames to 17, after midnight.' },
    { q: 'Who scored the winning goal in the 2026 World Cup final?', o: ['Ferran Torres', 'Lamine Yamal', 'Nico Williams', 'Mikel Oyarzabal', 'Dani Olmo', 'Pedri'], n: 'He came off the bench and scored in the 106th minute. Spain 1, Argentina 0.' },
    { q: 'Which sixth-tier club knocked the holders, Crystal Palace, out of the FA Cup in January?', o: ['Macclesfield', 'Chorley', 'Tamworth', 'Altrincham', 'Kidderminster Harriers', 'Boston United'], n: 'Macclesfield were 117 places below Palace.' },
    { q: 'How many gold medals did Norwegian skier Johannes Klæbo win at the Winter Olympics in February?', o: ['Six', 'Three', 'Four', 'Five', 'Two', 'Seven'], n: 'He entered six events and won all six.' },
    { q: 'Who did Tyrone beat in the 2021 All-Ireland senior football final?', o: ['Mayo', 'Kerry', 'Dublin', 'Donegal', 'Galway', 'Armagh'] }
  ] },
  { id: 'malachy', name: 'The Malachy Hughes Round', blurb: 'What did Malachy say?', qs: [] }
];
