// THE QUIZ. Eight rounds of five. In each question the FIRST option is the right
// answer; the page shuffles them. "n" is an optional note shown with the answer.
// A round with no questions yet is skipped. "Where am I?" is filled in on the
// setup screen, where you add a picture and mark the place on a map.
const QUIZ = [
  { id: 'malachy', name: 'The Malachy Hughes Round', blurb: 'What did Malachy say?', qs: [] },
  { id: 'kate', name: 'The Kate Hughes Round', blurb: 'What did Kate say?', qs: [] },
  { id: 'where', name: 'Where Am I?', blurb: 'Look at the TV, then drop your pin on the map. Closest gets 100 points, second 50, third 25.', kind: 'map', qs: [] },
  { id: 'y2026', name: '2026', blurb: 'How much of this year do you remember?', qs: [
    { q: 'Who won the 2026 World Cup?', o: ['Spain', 'Argentina', 'France', 'Brazil'], n: 'They beat Argentina 1-0 after extra time.' },
    { q: 'Mayo ended a 75-year wait for Sam Maguire this year. Who did they beat in the final?', o: ['Kerry', 'Dublin', 'Armagh', 'Galway'], n: 'Mayo 1-20, Kerry 1-17.' },
    { q: 'Which country won Eurovision with “Bangaranga”?', o: ['Bulgaria', 'Romania', 'Israel', 'Finland'], n: 'It was their first ever win.' },
    { q: 'Which former footballer won I’m a Celebrity?', o: ['Wayne Rooney', 'Peter Crouch', 'Roy Keane', 'Joe Hart'] },
    { q: 'Jessie Buckley won the Best Actress Oscar for which film?', o: ['Hamnet', 'Sinners', 'Weapons', 'One Battle After Another'] }
  ] },
  { id: 'kelgar', name: 'Northern Cryogenics and Kelgar', blurb: 'How well do you know the business?', qs: [] },
  { id: 'gables', name: 'The Gables', blurb: 'Table for one round, please.', qs: [] },
  { id: 'history', name: 'History', blurb: 'A long time ago…', qs: [
    { q: 'In what year did the Titanic sink?', o: ['1912', '1908', '1910', '1914'] },
    { q: 'Hugh O’Neill, Earl of Tyrone, had his main stronghold in which town?', o: ['Dungannon', 'Omagh', 'Cookstown', 'Strabane'] },
    { q: 'In the Flight of the Earls in 1607, which lough did they sail from?', o: ['Lough Swilly', 'Lough Foyle', 'Strangford Lough', 'Carlingford Lough'], n: 'They left from Rathmullan in Donegal.' },
    { q: 'Which Irish leader was shot dead at Béal na Bláth in 1922?', o: ['Michael Collins', 'Arthur Griffith', 'James Connolly', 'Éamon de Valera'] },
    { q: 'Which country gave the Statue of Liberty to the United States?', o: ['France', 'Britain', 'Spain', 'Italy'] }
  ] },
  { id: 'eskragh', name: 'The Eskragh Round', blurb: 'One for the locals.', qs: [] }
];
