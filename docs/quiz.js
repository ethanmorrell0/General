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
  { id: 'history', name: 'History', blurb: 'From ancient times to the moon landing.', qs: [
    { q: 'In what year did the Berlin Wall fall?', o: ['1989', '1985', '1987', '1991', '1983', '1993'] },
    { q: 'Who was the first person to walk on the Moon?', o: ['Neil Armstrong', 'Buzz Aldrin', 'Yuri Gagarin', 'Michael Collins', 'John Glenn', 'Alan Shepard'], n: 'Michael Collins was there too. He stayed in orbit while the others landed.' },
    { q: 'Which Roman town was buried when Mount Vesuvius erupted in AD 79?', o: ['Pompeii', 'Carthage', 'Verona', 'Ravenna', 'Syracuse', 'Ostia'] },
    { q: 'Which war lasted from 1337 to 1453?', o: ['The Hundred Years’ War', 'The Thirty Years’ War', 'The Wars of the Roses', 'The Crimean War', 'The Seven Years’ War', 'The Boer War'], n: 'So it really lasted 116 years.' },
    { q: 'Which country gave the Statue of Liberty to the United States?', o: ['France', 'Britain', 'Spain', 'Italy', 'Germany', 'The Netherlands'] },
    { q: 'Who was the first woman to win a Nobel Prize?', o: ['Marie Curie', 'Florence Nightingale', 'Mother Teresa', 'Rosalind Franklin', 'Ada Lovelace', 'Amelia Earhart'], n: 'She won for physics in 1903, then again for chemistry in 1911.' }
  ] },
  { id: 'eskragh', name: 'The Eskragh Art Round', blurb: 'You’ll see a picture from the walls of the house. Which room is it in?', qs: [
    { q: 'Which room is this picture in?', room: 'Bathroom', img: 'art/1.jpg' },
    { q: 'Which room is this picture in?', room: 'Blue room', img: 'art/2.jpg' },
    { q: 'Which room is this picture in?', room: 'Back door room', img: 'art/3.jpg' },
    { q: 'Which room is this picture in?', room: 'Back kitchen', img: 'art/4.jpg' },
    { q: 'Which room is this picture in?', room: 'Gareth’s room', img: 'art/5.jpg' },
    { q: 'Which room is this picture in?', room: 'Miley suite', img: 'art/6.jpg' }
  ] },
  { id: 'geography', name: 'Geography', blurb: 'From Lough Neagh to the far side of the world.', qs: [
    { q: 'Lough Neagh touches five of Northern Ireland’s six counties. Which one misses out?', o: ['Fermanagh', 'Down', 'Derry', 'Armagh', 'Tyrone', 'Antrim'] },
    { q: 'What is the capital of Australia?', o: ['Canberra', 'Sydney', 'Melbourne', 'Perth', 'Brisbane', 'Adelaide'] },
    { q: 'Counting overseas territories, which country has the most time zones?', o: ['France', 'Russia', 'United States', 'China', 'United Kingdom', 'Canada'], n: 'France has 12, thanks to its islands around the world. China has just one.' },
    { q: 'What is the highest mountain in Northern Ireland?', o: ['Slieve Donard', 'Sawel', 'Slieve Gullion', 'Cuilcagh', 'Slieve Croob', 'Slemish'] },
    { q: 'Which is the only US state that borders just one other state?', o: ['Maine', 'Florida', 'Washington', 'Rhode Island', 'South Carolina', 'Delaware'], n: 'Its only neighbour is New Hampshire. The rest is Canada and the sea.' },
    { q: 'What is the smallest county in Ireland?', o: ['Louth', 'Carlow', 'Longford', 'Dublin', 'Armagh', 'Leitrim'] }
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
  { id: 'where', name: 'Where Am I?', blurb: 'Look at the TV, then drop your pin on the map. Closest gets 100 points, second 50, third 25.', kind: 'map', qs: [
    { q: 'Where am I?', name: 'Railway Road, Dungannon', at: [54.50147, -6.77232], img: 'places/1.jpg' },
    { q: 'Where am I?', name: 'Thomas Street, Dungannon', at: [54.50744, -6.76891], img: 'places/2.jpg' },
    { q: 'Where am I?', name: 'Ivybank Park, Donaghmore', at: [54.53234, -6.81033], img: 'places/3.jpg' },
    { q: 'Where am I?', name: 'Granville Estate, Granville', at: [54.48888, -6.80147], img: 'places/4.jpg' },
    { q: 'Where am I?', name: 'Circular Road, Dungannon', at: [54.50586, -6.76374], img: 'places/5.jpg' }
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
