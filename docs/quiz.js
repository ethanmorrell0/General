// THE QUIZ. Eight rounds of five. In each question the FIRST option is the right
// answer; the page shuffles them. "n" is an optional note shown with the answer.
// A round with no questions yet is skipped. "Where am I?" needs a picture, the
// place name and its position; more places can be added on the setup screen.
const QUIZ = [
  { id: 'malachy', name: 'The Malachy Hughes Round', blurb: 'What did Malachy say?', qs: [] },
  { id: 'kate', name: 'The Kate Hughes Round', blurb: 'What did Kate say?', qs: [] },
  { id: 'where', name: 'Where Am I?', blurb: 'Look at the TV, then drop your pin on the map. Closest gets 100 points, second 50, third 25.', kind: 'map', qs: [
    { q: 'Where am I?', name: 'Railway Road, Dungannon', at: [54.50147, -6.77232], img: 'places/1.jpg' },
    { q: 'Where am I?', name: 'Thomas Street, Dungannon', at: [54.50744, -6.76891], img: 'places/2.jpg' },
    { q: 'Where am I?', name: 'Ivybank Park, Donaghmore', at: [54.53234, -6.81033], img: 'places/3.jpg' },
    { q: 'Where am I?', name: 'Granville Estate, Granville', at: [54.48888, -6.80147], img: 'places/4.jpg' },
    { q: 'Where am I?', name: 'Circular Road, Dungannon', at: [54.50586, -6.76374], img: 'places/5.jpg' }
  ] },
  { id: 'y2026', name: '2026', blurb: 'How closely were you paying attention this year?', qs: [
    { q: 'Who scored the winning goal in the 2026 World Cup final?', o: ['Ferran Torres', 'Lamine Yamal', 'Nico Williams', 'Mikel Oyarzabal'], n: 'He came off the bench and scored in the 106th minute. Spain 1, Argentina 0.' },
    { q: 'Which sixth-tier club knocked the holders, Crystal Palace, out of the FA Cup in January?', o: ['Macclesfield', 'Chorley', 'Tamworth', 'Altrincham'], n: 'Macclesfield were 117 places below Palace.' },
    { q: 'Four astronauts flew around the Moon on Artemis II in April. Three were American. Which country was the fourth from?', o: ['Canada', 'Japan', 'Italy', 'France'], n: 'Jeremy Hansen, from the Canadian Space Agency.' },
    { q: 'How many gold medals did Norwegian skier Johannes Klæbo win at the Winter Olympics in February?', o: ['Six', 'Three', 'Four', 'Five'], n: 'He entered six events and won all six.' },
    { q: 'Which Irish singer got to number one this month with Elton John, singing “Step Into Christmas”?', o: ['CMAT', 'Imelda May', 'Hozier', 'Dermot Kennedy'], n: 'It took the song 53 years to get to the top.' }
  ] },
  { id: 'kelgar', name: 'Northern Cryogenics and Kelgar', blurb: 'How well do you know the business?', qs: [] },
  { id: 'gables', name: 'The Gables', blurb: 'Table for one round, please.', qs: [] },
  { id: 'history', name: 'History', blurb: 'From ancient times to the moon landing.', qs: [
    { q: 'In what year did the Berlin Wall fall?', o: ['1989', '1985', '1987', '1991'] },
    { q: 'Who was the first person to walk on the Moon?', o: ['Neil Armstrong', 'Buzz Aldrin', 'Yuri Gagarin', 'Michael Collins'], n: 'Michael Collins was there too. He stayed in orbit while the others landed.' },
    { q: 'Which Roman town was buried when Mount Vesuvius erupted in AD 79?', o: ['Pompeii', 'Carthage', 'Verona', 'Ravenna'] },
    { q: 'Which war lasted from 1337 to 1453?', o: ['The Hundred Years’ War', 'The Thirty Years’ War', 'The Wars of the Roses', 'The Crimean War'], n: 'So it really lasted 116 years.' },
    { q: 'Which country gave the Statue of Liberty to the United States?', o: ['France', 'Britain', 'Spain', 'Italy'] }
  ] },
  { id: 'eskragh', name: 'The Eskragh Round', blurb: 'One for the locals.', qs: [] }
];
