// THE QUIZ. Change any question here. In multiple-choice questions the FIRST
// option is the right answer; the page shuffles them before showing them.
// Tunes are [note, beats]; "+" means an octave up, "-" an octave down.
const QUIZ = [
  { id: 'crackers', name: 'Christmas Crackers', blurb: 'Easy ones to warm up. Faster answers score more.', kind: 'choice', secs: 20, qs: [
    { q: 'In The Twelve Days of Christmas, how many lords are a-leaping?', o: ['Ten', 'Nine', 'Eleven', 'Twelve'] },
    { q: 'Which plant do people kiss under at Christmas?', o: ['Mistletoe', 'Holly', 'Ivy', 'Poinsettia'] },
    { q: 'Which of these is NOT one of Santa’s reindeer?', o: ['Bouncer', 'Vixen', 'Comet', 'Prancer'] },
    { q: 'The wise men brought gold, frankincense and what else?', o: ['Myrrh', 'Silver', 'Silk', 'Honey'] },
    { q: 'Counting Jacob Marley, how many ghosts visit Scrooge in A Christmas Carol?', o: ['Four', 'Three', 'Five', 'Two'], n: 'Marley, then Past, Present and Yet to Come.' },
    { q: 'In which country is KFC a popular Christmas dinner?', o: ['Japan', 'Brazil', 'Sweden', 'Canada'] },
    { q: 'Good King Wenceslas looked out on the feast of which saint?', o: ['Stephen', 'Nicholas', 'Andrew', 'Patrick'], n: 'St Stephen’s Day is 26 December.' },
    { q: 'Which country sends London’s Trafalgar Square its Christmas tree every year?', o: ['Norway', 'Germany', 'Finland', 'Canada'], n: 'A thank-you for support in the Second World War.' }
  ] },
  { id: 'emoji', name: 'Emoji Films', blurb: 'Name the Christmas film from the emojis.', kind: 'choice', secs: 25, qs: [
    { q: 'Which film is this?', big: '🏠👦🎄', o: ['Home Alone', 'The Holiday', 'Jingle All the Way', 'Deck the Halls'] },
    { q: 'Which film is this?', big: '🧝🗽🍝', o: ['Elf', 'The Santa Clause', 'Fred Claus', 'Arthur Christmas'] },
    { q: 'Which film is this?', big: '🚂❄️🎅', o: ['The Polar Express', 'Klaus', 'The Snowman', 'White Christmas'] },
    { q: 'Which film is this?', big: '👭👑❄️⛄', o: ['Frozen', 'The Snowman', 'Jack Frost', 'Klaus'] },
    { q: 'Which film is this?', big: '💚😠🎁', o: ['The Grinch', 'Gremlins', 'Bad Santa', 'Shrek the Halls'] },
    { q: 'Which film is this?', big: '🐸🐷👻🎩', o: ['The Muppet Christmas Carol', 'Scrooged', 'The Nightmare Before Christmas', 'Gremlins'] },
    { q: 'Which film is this?', big: '🎃💀🎄', o: ['The Nightmare Before Christmas', 'Scrooged', 'Krampus', 'Gremlins'] },
    { q: 'Which film is this?', big: '👮🏢💥🎄', o: ['Die Hard', 'Home Alone 2', 'Jingle All the Way', 'Bad Santa'], n: 'Yes, it counts as a Christmas film.' }
  ] },
  { id: 'tunes', name: 'Name That Carol', blurb: 'Turn the sound up. Name the tune as fast as you can.', kind: 'choice', secs: 30, qs: [
    { q: 'What’s this tune?', bpm: 190, tune: 'E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2', o: ['Jingle Bells', 'Deck the Halls', 'Frosty the Snowman', 'Sleigh Ride'] },
    { q: 'What’s this tune?', bpm: 110, tune: 'G1.5 A.5 G1 E3 G1.5 A.5 G1 E3 +D2 +D1 B3 +C2 +C1 G3', o: ['Silent Night', 'Away in a Manger', 'The First Noel', 'O Little Town of Bethlehem'] },
    { q: 'What’s this tune?', bpm: 150, tune: 'G1.5 F.5 E1 D1 C1 D1 E1 C1 D.5 E.5 F.5 D.5 E1.5 D.5 C1 -B1 C2', o: ['Deck the Halls', 'Good King Wenceslas', 'Jingle Bells', 'Ding Dong Merrily on High'] },
    { q: 'What’s this tune?', bpm: 160, tune: 'G1 +C1 +C.5 +D.5 +C.5 B.5 A1 A1 A1 +D1 +D.5 +E.5 +D.5 +C.5 B1 G1 G1 +E1 +E.5 +F.5 +E.5 +D.5 +C1 A1 G.5 G.5 A1 +D1 B1 +C2', o: ['We Wish You a Merry Christmas', 'Here We Come A-wassailing', 'The Holly and the Ivy', 'I Saw Three Ships'] },
    { q: 'What’s this tune?', bpm: 100, tune: '+C1 B.75 A.25 G1.5 F.5 E1 D1 C1.5 G.5 A1.5 A.5 B1.5 B.5 +C3', o: ['Joy to the World', 'Hark! The Herald Angels Sing', 'O Come, All Ye Faithful', 'Angels from the Realms of Glory'] },
    { q: 'What’s this tune?', bpm: 100, tune: 'E.5 D.5 C1.5 D.5 E.5 F.5 G2 A.5 B.5 +C1 B1 A1 G2', o: ['The First Noel', 'Silent Night', 'O Holy Night', 'In the Bleak Midwinter'] }
  ] },
  { id: 'challenges', name: 'Off Your Seats', blurb: 'Phones down. The host picks the winners.', kind: 'challenge', qs: [
    { q: 'Scavenger dash', d: 'First back with something red, something that jingles and an odd sock.' },
    { q: 'One-handed wrapping', d: 'In pairs, wrap a present using one hand each. The neatest parcel after two minutes wins.' },
    { q: 'Christmas charades', d: 'One actor from each side. Most Christmas films or songs guessed in 60 seconds wins.' }
  ] },
  { id: 'closest', name: 'Closest Wins', blurb: 'Type your best guess. The nearest three score.', kind: 'number', secs: 40, qs: [
    { q: 'If you got every present in The Twelve Days of Christmas, how many would you have in total?', a: 364 },
    { q: 'In what year was the first commercial Christmas card produced?', a: 1843, n: 'The same year A Christmas Carol was published.' },
    { q: 'In what year was Home Alone released?', a: 1990 },
    { q: 'How many minutes are there in twelve days?', a: 17280 },
    { q: 'In what year was Silent Night first performed?', a: 1818, n: 'In Oberndorf, Austria, on Christmas Eve.' }
  ] },
  { id: 'photos', name: 'Whose Baby Photo?', blurb: 'Who is the little one on the screen?', kind: 'choice', secs: 25, qs: [] },
  { id: 'family', name: 'Family Trivia', blurb: 'How well do you know this lot?', kind: 'choice', secs: 25, qs: [] },
  { id: 'likely', name: 'Most Likely To…', blurb: 'Vote for someone in the room. Agree with the most people to score.', kind: 'vote', secs: 30, qs: [
    { q: 'Who’s most likely to fall asleep before pudding?' },
    { q: 'Who’s most likely to shake the presents to guess what’s inside?' },
    { q: 'Who’s most likely to eat the last chocolate and leave the wrapper in the tin?' },
    { q: 'Who’s most likely to still be wrapping at midnight on Christmas Eve?' },
    { q: 'Who’s most likely to cheat at a board game?' },
    { q: 'Who’s most likely to burn the dinner?' },
    { q: 'Who’s most likely to cry at a Christmas advert?' },
    { q: 'Who’s most likely to be up first on Christmas morning?' }
  ] },
  { id: 'final', name: 'The Final Bet', blurb: 'One last question. Bet as many of your points as you dare.', kind: 'choice', secs: 30, qs: [
    { q: 'In which city was The Nutcracker ballet first performed?', o: ['St Petersburg', 'Moscow', 'Vienna', 'Paris'], n: 'At the Mariinsky Theatre in December 1892.' }
  ] }
];
