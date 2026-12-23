/* eslint-disable */
/* The Circumlocution Office — demo content: people, rooms, papers, cases, actions.
   Everything the player can do with a paper lives in ACTIONS. */
export const CO = (function () {
  const FACES = [
    { name: 'I · South', rooms: ['waiting', 'office', 'quill'] },
    { name: 'II · East', rooms: ['cashier', 'copying', 'tea'] },
    { name: 'III · North', rooms: ['archive', 'post', 'wc'] },
    { name: 'IV · West', rooms: ['wobbler', 'hound', 'stationery'] },
  ];

  const ROOMS = {
    waiting: { name: 'Waiting Room', no: 1, intro: 'Petitioners wait here, sometimes for years. Collect their papers and, one day, hand them the answer.' },
    office: { name: 'Your Desk', no: 2, who: null, intro: 'Your own desk. The tray holds any number of papers; your satchel only five.' },
    quill: { name: 'Records', no: 3, who: 'quill' },
    cashier: { name: 'Cashier', no: 4, who: 'sprodgkin' },
    copying: { name: 'Copying Room', no: 5, intro: 'Fair copies only. Nobody is here; the scriveners left in 1819.' },
    tea: { name: 'Tea Room', no: 6, intro: 'A kettle, six cups, and the only warm stove on the floor.' },
    archive: { name: 'Archive', no: 7, intro: 'Everything ever filed, in an order known to nobody.' },
    post: { name: 'Post Room', no: 8, who: 'snagsby' },
    wc: { name: 'W.C.', no: 9, intro: 'Mr Barnacle never opens these doors. Nobody may stay long, though.' },
    wobbler: { name: 'Patents', no: 10, who: 'wobbler' },
    hound: { name: 'Mr Tuttle', no: 11, who: 'tuttle' },
    stationery: { name: 'Stationery', no: 12, intro: 'Blank forms, in their thousands. Take only what is needed.' },
  };

  const PEOPLE = {
    quill: { name: 'Miss Quill', kind: 'quill', title: 'Records (owl)', friend: 4, chore: 'cards', ask: '“Since you are standing there: my card index. Some fool has filed Pell under T again. Would you put the drawer in order? Alphabetically. As God intended.”', choreName: 'Sort her card index',
      tea: { strength: 'weak', add: 'lemon', sugar: 'none' }, lunch: true,
      hello: ['Name? Department? Purpose? In that order, if you please.', 'Mm. You again.', 'One does like a tidy clerk.'] },
    wobbler: { name: 'Mr Wobbler', kind: 'wobbler', title: 'Patents (mole)', friend: 2, chore: 'drawings', ask: '“You have hands, I see. My drawings have got out of date order, which is the only order there is. Would you? Mind the crumbs.”', choreName: 'Put his drawings in date order',
      tea: { strength: 'strong', add: 'milk', sugar: 'two' }, onlyLunch: true,
      hello: ['I am at my luncheon. Be quick, and do not drip.', 'Patents? Everyone wants patents.', 'Mm-hm. Chewing. Speak.'] },
    sprodgkin: { name: 'Mr Sprodgkin', kind: 'pug', title: 'Cashier (pug)', friend: 3, chore: 'coins', ask: '“The till is a farthing out. It is always a farthing out. Would you count it with me? Exactly, mind.”', choreName: 'Count the till with him',
      tea: { strength: 'strong', add: 'milk', sugar: 'none' }, lunch: true,
      hello: ['Fees are payable in advance, in coin, exactly.', 'To the penny, if you please.', 'Not a farthing over.'] },
    snagsby: { name: 'Mr Snagsby', kind: 'badger', title: 'Post (badger)', friend: 5, chore: 'letters', ask: '“Not to put too fine a point upon it, the afternoon post is a mountain. Would you lend a hand with the pigeonholes?”', choreName: 'Help sort the afternoon post',
      tea: { strength: 'weak', add: 'milk', sugar: 'one' }, lunch: true,
      hello: ['Not to put too fine a point upon it, how can I help?', 'My little woman says I talk too much. Do I?', 'Ah, the young clerk!'] },
    tuttle: { name: 'Mr Tuttle', kind: 'hound', title: 'Your predecessor (basset)', friend: 8,
      hello: ['Forty years at that desk, my boy. Forty.', 'Sit, sit. Mind the dog hair; it is mine.'] },
  };

  // papers the player can carry
  const DOCS = {
    PET_D: 'Doyce petition (uncorrected)', PET_D_OK: 'Doyce petition', FORM_P7: 'Blank form P/7', CLS_D: 'Classification slip (Doyce)',
    CLS_D_IMP: 'Slip: "Improvement" (Doyce)', EXT_D: 'Archive extract P-17', STAMP_P: 'Patent stamp', P7_SIGNED: 'P/7, signed', P7_REG: 'P/7, registered',
    PET_R: 'Dorrit petition (uncorrected)', PET_R_OK: 'Dorrit petition', CRED: 'List of creditors', STMT: 'Statement of debts', CLS_R: 'Classification slip (Dorrit)',
    REPLIES: 'Creditors’ replies', FORM_R3: 'Blank form R/3', R3_SIGNED: 'R/3 release, signed',
    PET_S: 'Smike petition (uncorrected)', PET_S_OK: 'Smike petition', REC_S: 'Parish record (Smike)', COPY_S: 'Fair copy of record', CLS_S: 'Classification slip (Smike)',
    CONSENT: 'Squeers’ consent', FORM_G2: 'Blank form G/2', STAMP_G: 'Fee stamp G/2', G2_SIGNED: 'G/2 guardianship, signed', LOST_S: 'Slip: "Lost Property" (Smike)', RECEIPT_S: 'Lost-property receipt',
    NOTES_J: 'Notes of Jo’s story', PET_J: 'Jo’s petition', REF_J: 'Character reference', NOPARISH: 'Certificate: no parish', CLS_J: 'Classification slip (Jo)',
    FEE_J: 'Licence fee receipt', FORM_L1: 'Blank form L/1', L1_SIGNED: 'L/1 licence, signed',
    TEA_quill: 'Cup of tea for Miss Quill', TEA_wobbler: 'Cup of tea for Mr Wobbler', TEA_sprodgkin: 'Cup of tea for Mr Sprodgkin', TEA_snagsby: 'Cup of tea for Mr Snagsby',
  };

  const CASES = {
    doyce: { name: 'Mr Doyce’s patent', who: 'doyce', petitioner: 'Daniel Doyce', act: 1, deadline: 2, start: { P7_REG: 'post' }, told: 'They tell me the Post Room registers patents, once they are signed. Signed by whom, nobody would say.',
      blurb: 'An engineer has invented something useful. He has been waiting twelve years for permission to use it.',
      steps: [
        ['PET_D', 'Take his petition', 'Waiting Room'], ['PET_D_OK', 'Correct it at your desk', 'Your Desk'], ['FORM_P7', 'Blank form P/7', 'Stationery'],
        ['CLS_D', 'Classification slip', 'Miss Quill'], ['EXT_D', 'Archive extract P-17', 'Archive'], ['STAMP_P', 'Patent stamp (3s)', 'Cashier'],
        ['P7_SIGNED', 'Signature (P/7 + slip + extract + stamp)', 'Mr Wobbler, at luncheon only'], ['P7_REG', 'Register it', 'Post Room'], ['done', 'Hand it to Mr Doyce', 'Waiting Room'] ],
      tips: ['Loophole: if Miss Quill likes you (6), she can class it as an "Improvement" and no archive extract is needed.',
             'Dirty: Mr Wobbler will sign a bare P/7 for 6s. He will remember it.'] },
    jo: { name: 'Jo’s licence', who: 'jo', petitioner: 'Jo, crossing-sweeper', act: 2, deadline: 6, start: { L1_SIGNED: null }, told: 'Jo needs a licence to remain, form L/1. Nobody knows who signs those.',
      blurb: 'A boy who sweeps a crossing keeps being told to move on. A licence would let him stay. He is not well.',
      steps: [
        ['NOTES_J', 'Hear his story', 'Waiting Room'], ['PET_J', 'Write his petition for him', 'Copying Room'], ['REF_J', 'Character reference (friendship 4)', 'Mr Snagsby'],
        ['NOPARISH', 'Search for his parish', 'Archive'], ['CLS_J', 'Classification (petition + certificate)', 'Miss Quill'], ['FEE_J', 'Licence fee (4s)', 'Cashier'],
        ['FORM_L1', 'Blank form L/1', 'Stationery'], ['L1_SIGNED', 'Signature (L/1 + slip + reference + fee)', 'Mr Sprodgkin, mornings only'], ['done', 'Hand it to Jo', 'Waiting Room'] ],
      tips: ['Loophole: Mr Snagsby (7) knows the boy and will pay the fee himself.', 'Dirty: Miss Quill will class him without a parish for 4s.'] },
    smike: { name: 'Smike’s release', who: 'nicholas', petitioner: 'Nicholas Nickleby', act: 2, deadline: 9, start: { G2_SIGNED: 'quill' }, told: 'Nicholas was told Records grants guardianships, on form G/2.',
      blurb: 'Nicholas wants guardianship of Smike, a young man kept at a Yorkshire school.',
      steps: [
        ['PET_S', 'Take the petition', 'Waiting Room'], ['PET_S_OK', 'Correct it', 'Your Desk'], ['REC_S', 'Parish record', 'Archive'], ['COPY_S', 'Fair copy of the record', 'Copying Room'],
        ['CLS_S', 'Classification', 'Miss Quill'], ['CONSENT', 'Write to Mr Squeers (2 days)', 'Post Room'], ['FORM_G2', 'Blank form G/2', 'Stationery'], ['STAMP_G', 'Fee stamp (2s)', 'Cashier'],
        ['G2_SIGNED', 'Signature (G/2 + slip + copy + consent + stamp)', 'Miss Quill'], ['done', 'Hand it to Nicholas', 'Waiting Room'] ],
      tips: ['Loophole: Miss Quill (6) may reclassify Smike as Lost Property, which Mr Snagsby can simply return.', 'Dirty: Miss Quill signs G/2 without the consent for 6s.'] },
    dorrit: { name: 'Mr Dorrit’s release', who: 'amy', petitioner: 'Amy Dorrit', act: 2, deadline: 12, start: { R3_SIGNED: 'barnacle' }, told: 'Amy was told that only Mr Barnacle himself may sign a release, form R/3.',
      blurb: 'Her father has been in the Marshalsea debtors’ prison for twenty-three years.',
      steps: [
        ['PET_R', 'Take the petition', 'Waiting Room'], ['PET_R_OK', 'Correct it', 'Your Desk'], ['CRED', 'List of creditors', 'Archive'], ['STMT', 'Statement of debts (2s)', 'Cashier'],
        ['CLS_R', 'Classification', 'Miss Quill'], ['REPLIES', 'Write to the creditors (2 days)', 'Post Room'], ['FORM_R3', 'Blank form R/3', 'Stationery'],
        ['R3_SIGNED', 'Signature (R/3 + slip + statement + replies)', 'Mr Barnacle Jr., in person'], ['done', 'Hand it to Amy', 'Waiting Room'] ],
      tips: ['Loophole: Mr Snagsby (6) sends by the fast mail (1 day); Mr Sprodgkin (7) can mark the debts compounded at once.',
             'Dirty: Mr Snagsby slips the R/3 into Barnacle’s out-tray for 5s. Barnacle signs anything in it.'] },
  };

  // where: room id, or 'barnacle' (talk to him in a corridor)
  // path: official | loophole | dirty | none
  const A = [];
  const act = (o) => A.push(Object.assign({ needs: [], gives: [], keep: [], cost: 0, mins: 10, path: 'official' }, o));

  // ---------- Doyce
  act({ id: 'd_take', always: true, case: 'doyce', room: 'waiting', who: 'doyce', label: 'Take Mr Doyce’s petition', gives: ['PET_D'], mins: 15 });
  act({ id: 'd_fix', always: true, case: 'doyce', room: 'office', label: 'Correct Mr Doyce’s petition', needs: ['PET_D'], gives: ['PET_D_OK'], mg: 'petition', mgData: 'doyce', mins: 5 });
  act({ id: 'd_form', case: 'doyce', room: 'stationery', label: 'Take a blank P/7', gives: ['FORM_P7'], mins: 5 });
  act({ id: 'd_cls', case: 'doyce', room: 'quill', who: 'quill', label: 'Ask for a classification slip', needs: ['PET_D_OK'], gives: ['CLS_D'], mins: 20 });
  act({ id: 'd_imp', tip: 'improvement', case: 'doyce', room: 'quill', who: 'quill', label: 'Ask her to class it as an "Improvement"', needs: ['PET_D_OK'], gives: ['CLS_D_IMP'], path: 'loophole', mins: 15 });
  act({ id: 'd_ext', case: 'doyce', room: 'archive', label: 'Find extract P-17', gives: ['EXT_D'], mg: 'archive', mgData: 'P-17', mins: 5 });
  act({ id: 'd_stamp', case: 'doyce', room: 'cashier', who: 'sprodgkin', label: 'Buy a patent stamp', gives: ['STAMP_P'], cost: 3, mins: 10 });
  act({ id: 'd_sign', case: 'doyce', room: 'wobbler', who: 'wobbler', label: 'Have P/7 signed', needs: ['FORM_P7', 'CLS_D', 'EXT_D', 'STAMP_P'], gives: ['P7_SIGNED'], mins: 20 });
  act({ id: 'd_sign2', tip: 'improvement', case: 'doyce', room: 'wobbler', who: 'wobbler', label: 'Have P/7 signed as an Improvement', needs: ['FORM_P7', 'CLS_D_IMP', 'STAMP_P'], gives: ['P7_SIGNED'], path: 'loophole', mins: 20 });
  act({ id: 'd_bribe', case: 'doyce', room: 'wobbler', who: 'wobbler', label: 'Slip him 6s to sign a bare P/7', needs: ['FORM_P7'], gives: ['P7_SIGNED'], cost: 6, path: 'dirty', mins: 5 });
  act({ id: 'd_reg', case: 'doyce', room: 'post', who: 'snagsby', label: 'Register the signed P/7', needs: ['P7_SIGNED'], gives: ['P7_REG'], mins: 15 });
  act({ id: 'd_done', case: 'doyce', room: 'waiting', who: 'doyce', label: 'Give Mr Doyce his patent', needs: ['P7_REG'], complete: true, mins: 10 });

  // ---------- Jo
  act({ id: 'j_hear', always: true, case: 'jo', room: 'waiting', who: 'jo', label: 'Hear Jo out (he cannot write)', gives: ['NOTES_J'], mins: 25 });
  act({ id: 'j_write', case: 'jo', room: 'copying', label: 'Write Jo’s petition for him', needs: ['NOTES_J'], gives: ['PET_J'], mg: 'copy', mgData: 'jo', mins: 5 });
  act({ id: 'j_ref', case: 'jo', room: 'post', who: 'snagsby', label: 'Ask for a character reference', gives: ['REF_J'], minF: 4, mins: 15 });
  act({ id: 'j_par', case: 'jo', room: 'archive', label: 'Search for Jo’s parish', gives: ['NOPARISH'], mg: 'archive', mgData: 'J-00', mins: 5 });
  act({ id: 'j_cls', case: 'jo', room: 'quill', who: 'quill', label: 'Ask for a classification slip', needs: ['PET_J', 'NOPARISH'], gives: ['CLS_J'], mins: 20 });
  act({ id: 'j_bribe', case: 'jo', room: 'quill', who: 'quill', label: 'Slip her 4s to class him without a parish', needs: ['PET_J'], gives: ['CLS_J'], cost: 4, path: 'dirty', mins: 5 });
  act({ id: 'j_fee', case: 'jo', room: 'cashier', who: 'sprodgkin', label: 'Pay the licence fee', gives: ['FEE_J'], cost: 4, mins: 10 });
  act({ id: 'j_fee2', tip: 'snagfee', case: 'jo', room: 'post', who: 'snagsby', label: 'Mention that Jo cannot pay the fee', gives: ['FEE_J'], path: 'loophole', mins: 15 });
  act({ id: 'j_fee3', tip: 'waiver', case: 'jo', room: 'cashier', who: 'sprodgkin', label: 'Have the fee waived under §52 (minor of good character)', needs: ['REF_J'], keep: ['REF_J'], gives: ['FEE_J'], path: 'loophole', mins: 10 });
  act({ id: 'j_form', case: 'jo', room: 'stationery', label: 'Take a blank L/1', gives: ['FORM_L1'], mins: 5 });
  act({ id: 'j_sign', case: 'jo', room: 'cashier', who: 'sprodgkin', label: 'Have L/1 signed', needs: ['FORM_L1', 'CLS_J', 'REF_J', 'FEE_J'], gives: ['L1_SIGNED'], hours: [10, 13], mins: 20 });
  act({ id: 'j_done', case: 'jo', room: 'waiting', who: 'jo', label: 'Give Jo his licence', needs: ['L1_SIGNED'], complete: true, mins: 10 });

  // ---------- Smike
  act({ id: 's_take', always: true, case: 'smike', room: 'waiting', who: 'nicholas', label: 'Take Nicholas’s petition', gives: ['PET_S'], mins: 15 });
  act({ id: 's_fix', always: true, case: 'smike', room: 'office', label: 'Correct Nicholas’s petition', needs: ['PET_S'], gives: ['PET_S_OK'], mg: 'petition', mgData: 'smike', mins: 5 });
  act({ id: 's_rec', case: 'smike', room: 'archive', label: 'Find parish record Y-09', gives: ['REC_S'], mg: 'archive', mgData: 'Y-09', mins: 5 });
  act({ id: 's_copy', case: 'smike', room: 'copying', label: 'Make a fair copy of the record', needs: ['REC_S'], gives: ['COPY_S'], mg: 'copy', mgData: 'smike', mins: 5 });
  act({ id: 's_cls', case: 'smike', room: 'quill', who: 'quill', label: 'Ask for a classification slip', needs: ['PET_S_OK'], gives: ['CLS_S'], mins: 20 });
  act({ id: 's_lost', tip: 'lostprop', case: 'smike', room: 'quill', who: 'quill', label: 'Ask her to class Smike as Lost Property', needs: ['PET_S_OK'], gives: ['LOST_S'], path: 'loophole', mins: 15 });
  act({ id: 's_ret', tip: 'lostprop', case: 'smike', room: 'post', who: 'snagsby', label: 'Return the lost property to its finder', needs: ['LOST_S'], gives: ['RECEIPT_S'], path: 'loophole', mins: 15 });
  act({ id: 's_sq', case: 'smike', room: 'post', who: 'snagsby', label: 'Write to Mr Squeers for consent', needs: ['CLS_S'], keep: ['CLS_S'], post: { doc: 'CONSENT', days: 2 }, mins: 15 });
  act({ id: 's_form', case: 'smike', room: 'stationery', label: 'Take a blank G/2', gives: ['FORM_G2'], mins: 5 });
  act({ id: 's_stamp', case: 'smike', room: 'cashier', who: 'sprodgkin', label: 'Buy a G/2 fee stamp', gives: ['STAMP_G'], cost: 2, mins: 10 });
  act({ id: 's_sign', case: 'smike', room: 'quill', who: 'quill', label: 'Have G/2 signed', needs: ['FORM_G2', 'CLS_S', 'COPY_S', 'CONSENT', 'STAMP_G'], gives: ['G2_SIGNED'], mins: 20 });
  act({ id: 's_bribe', case: 'smike', room: 'quill', who: 'quill', label: 'Slip her 6s to sign G/2 without consent', needs: ['FORM_G2', 'PET_S_OK'], gives: ['G2_SIGNED'], cost: 6, path: 'dirty', mins: 5 });
  act({ id: 's_done', case: 'smike', room: 'waiting', who: 'nicholas', label: 'Give Nicholas the guardianship', needs: ['G2_SIGNED'], complete: true, mins: 10 });
  act({ id: 's_done2', tip: 'lostprop', case: 'smike', room: 'waiting', who: 'nicholas', label: 'Give Nicholas the lost-property receipt', needs: ['RECEIPT_S'], complete: true, path: 'loophole', mins: 10 });

  // ---------- Dorrit
  act({ id: 'r_take', always: true, case: 'dorrit', room: 'waiting', who: 'amy', label: 'Take Amy Dorrit’s petition', gives: ['PET_R'], mins: 15 });
  act({ id: 'r_fix', always: true, case: 'dorrit', room: 'office', label: 'Correct Amy’s petition', needs: ['PET_R'], gives: ['PET_R_OK'], mg: 'petition', mgData: 'dorrit', mins: 5 });
  act({ id: 'r_cred', case: 'dorrit', room: 'archive', label: 'Find creditors’ list D-23', gives: ['CRED'], mg: 'archive', mgData: 'D-23', mins: 5 });
  act({ id: 'r_chiv', ally: 'chivery', case: 'dorrit', room: 'waiting', label: 'Take the Marshalsea creditors’ book from Mr Chivery', gives: ['CRED'], path: 'loophole', mins: 10 });
  act({ id: 'r_stmt', case: 'dorrit', room: 'cashier', who: 'sprodgkin', label: 'Draw up a statement of debts', needs: ['CRED'], gives: ['STMT'], cost: 2, mins: 25 });
  act({ id: 'r_cls', case: 'dorrit', room: 'quill', who: 'quill', label: 'Ask for a classification slip', needs: ['PET_R_OK'], gives: ['CLS_R'], mins: 20 });
  act({ id: 'r_post', case: 'dorrit', room: 'post', who: 'snagsby', label: 'Write to the creditors', needs: ['STMT'], keep: ['STMT'], post: { doc: 'REPLIES', days: 2 }, mins: 15 });
  act({ id: 'r_fast', tip: 'fastmail', case: 'dorrit', room: 'post', who: 'snagsby', label: 'Write to the creditors by the fast mail', needs: ['STMT'], keep: ['STMT'], post: { doc: 'REPLIES', days: 1 }, path: 'loophole', mins: 15 });
  act({ id: 'r_comp', tip: 'compound', case: 'dorrit', room: 'cashier', who: 'sprodgkin', label: 'Have the debts marked "compounded"', needs: ['STMT'], keep: ['STMT'], gives: ['REPLIES'], path: 'loophole', mins: 20 });
  act({ id: 'r_form', case: 'dorrit', room: 'stationery', label: 'Take a blank R/3', gives: ['FORM_R3'], mins: 5 });
  act({ id: 'r_sign', case: 'dorrit', room: 'barnacle', who: 'barnacle', label: 'Ask Mr Barnacle to sign the R/3', needs: ['FORM_R3', 'CLS_R', 'STMT', 'REPLIES'], gives: ['R3_SIGNED'], mins: 10 });
  act({ id: 'r_bribe', case: 'dorrit', room: 'post', who: 'snagsby', label: 'Pay 5s to slip the R/3 into Barnacle’s out-tray', needs: ['FORM_R3', 'STMT'], gives: ['R3_SIGNED'], cost: 5, path: 'dirty', mins: 10 });
  act({ id: 'r_done', case: 'dorrit', room: 'waiting', who: 'amy', label: 'Give Amy her father’s release', needs: ['R3_SIGNED'], complete: true, mins: 10 });

  // minigame data
  // Petitions to correct, one line at a time. Each line: what the petition says, what it should say, and two look-alikes.
  // The evidence is what the petitioner told you, and the Manual.
  const PETITIONS = {
    doyce: { who: 'Mr Doyce', facts: ['My name is Daniel Doyce, engineer.', 'I live in Bleeding Heart Yard.', 'My invention is an improved engine for boring iron.', 'I petition the Circumlocution Office, as one must.'],
      rules: [['§ 3', 'A date has a comma between the day and the year.'], ['§ 60', 'Every petition is addressed to the Circumlocution Office.']],
      lines: [
        ['Addressed to', 'the Board of Trade', 'the Circumlocution Office', ['the Board of Works'], 'He petitions the Circumlocution Office, as one must; and § 60 says so too.'],
        ['The petitioner', 'Daniel Doyce, engineer', 'Daniel Doyce, engineer', ['Daniel Doyle, engineer', 'Daniel Doyce, engraver'], 'Exactly as he said it. Leave it be.'],
        ['Of', 'Bleeding Hart Yard', 'Bleeding Heart Yard', ['Bleeding Harte Yard'], 'Bleeding <i>Heart</i> Yard. One letter, one year.'],
        ['Prays a patent for', 'an improved engine for boring iron', 'an improved engine for boring iron', ['an engine for boring wood', 'a new engine for boring iron'], 'Exactly as he said. And “improved” matters: an improvement needs no search of prior art (§ 14).'],
        ['Dated', 'London, March 4 1826', 'London, March 4, 1826', ['London, March 4th 1826'], '§ 3: a comma between the day and the year.'],
      ] },
    smike: { who: 'Nicholas', facts: ['I am Nicholas Nickleby.', 'I ask guardianship of Smike, who is about nineteen.', 'He was kept at Dotheboys Hall, in Yorkshire.', 'The master there is Wackford Squeers.'],
      rules: [['§ 3', 'A date has a comma between the day and the year.'], ['§ 11', 'A signature in pencil is a draft, and does not exist.'], ['§ 62', 'An age is written in words, never in figures.']],
      lines: [
        ['The petitioner', 'Nicholas Nickleby', 'Nicholas Nickleby', ['Nicholas Nickelby'], 'As he said. Leave it.'],
        ['Asks guardianship of Smike, aged', '19', 'nineteen', ['twelve'], 'About nineteen, and § 62: an age in words.'],
        ['Lately kept at', 'Dotheboys Hall, in Lancashire', 'Dotheboys Hall, in Yorkshire', ['Dotheboys Hall, in Devonshire'], 'Dotheboys Hall is in <i>Yorkshire</i>.'],
        ['By its master', 'Mr Wackford Squires', 'Mr Wackford Squeers', ['Mr Wackford Squeer'], '<i>Squeers</i>, God help us.'],
        ['Dated', 'London, May 2 1826', 'London, May 2, 1826', ['London, May 2nd 1826'], '§ 3: the comma.'],
        ['Signed', 'N. Nickleby (in pencil)', 'N. Nickleby (in ink)', ['N. Nickleby (in chalk)'], '§ 11: pencil is a draft.'],
      ] },
    dorrit: { who: 'Amy Dorrit', facts: ['I am Amy Dorrit, his daughter.', 'My father is William Dorrit.', 'He has been in the Marshalsea twenty-three years.', 'He owes money to several creditors.'],
      rules: [['§ 3', 'A date has a comma between the day and the year.'], ['§ 11', 'A signature in pencil is a draft, and does not exist.'], ['§ 62', 'A number of years is written in words.'], ['§ 64', 'A petitioner states exactly how she is related.']],
      lines: [
        ['The petitioner', 'Amy Dorrit, wife of William Dorrit', 'Amy Dorrit, daughter of William Dorrit', ['Amy Dorrit, sister of William Dorrit'], 'She is his <i>daughter</i>; and § 64.'],
        ['A prisoner for debt in', 'the Fleet', 'the Marshalsea', ['the King’s Bench'], 'He is in <i>the Marshalsea</i>.'],
        ['These', '23 years', 'twenty-three years', ['twenty-two years'], '§ 62: in words.'],
        ['Owing money to', 'one creditor', 'several creditors', ['his creditor'], '<i>Several</i> creditors.'],
        ['Dated', 'London, June 9 1826', 'London, June 9, 1826', ['London, June 9th 1826'], '§ 3: the comma.'],
        ['Signed', 'A. Dorrit (in pencil)', 'A. Dorrit (in ink)', ['A. Dorrit (in crayon)'], '§ 11: ink, not pencil.'],
      ] },
  };
  const COPIES = {
    jo: 'Jo, crossing-sweeper, of no parish, asks leave to remain at his crossing.',
    smike: 'Smike, about nineteen, left at Dotheboys Hall as an infant.',
  };


  // loopholes a colleague offers once they like you enough; rumours hint at them earlier
  const TIPS = {
    improvement: { who: 'quill', minF: 6, case: 'doyce', line: '“Between ourselves… if it were an <i>improvement</i> to an existing engine, it would need no archive search at all. I could class it so.”', rumour: 'Miss Quill is very fond of the word “Improvement”. It saves a search, they say.' },
    lostprop: { who: 'quill', minF: 6, case: 'smike', line: '“A boy left at a school as an infant, never claimed… One might call him <i>Lost Property</i>. Lost property is simply returned to whoever found it. No consent needed.”', rumour: 'Miss Quill once classed a whole orphanage as Lost Property. Nobody has dared to correct her.' },
    snagfee: { who: 'snagsby', minF: 7, case: 'jo', line: '“Jo? I know the lad. Look here — I’ll pay his fee myself. Don’t tell my little woman.”', rumour: 'Mr Snagsby has a soft spot for a crossing-sweeper called Jo.' },
    fastmail: { who: 'snagsby', minF: 6, case: 'dorrit', line: '“For a friend, I can put creditors’ letters in the fast bag. Replies in a day, not two.”', rumour: 'There is a fast mail bag in the Post Room, for friends of Mr Snagsby.' },
    waiver: { who: 'sprodgkin', minF: 99, case: 'jo', line: '“§52. Quite correct. Waived.”', rumour: 'There is a paragraph in the Manual about fees for minors. Fifty-something.' },
    compound: { who: 'sprodgkin', minF: 7, case: 'dorrit', line: '“Between you and me, debts as old as Dorrit’s can be marked <i>compounded</i>. At a shilling in the pound. Nobody writes back to object.”', rumour: 'Mr Sprodgkin can mark old debts “compounded”, if he trusts you.' },
  };

  // personal stories, told once each when friendship reaches the level
  const ARCS = {
    quill: [
      [4, 'She straightens a card that is already straight. “Forty-one years I have kept this index. Every soul who ever petitioned this Office is in it. Except one card, which is not filed. Never mind which.”'],
      [6, '“Mr Sprodgkin takes his tea strong, like a cab-horse, and he has never once offered me a cup. Mr Wobbler, on the other hand, is a gentleman. He simply never speaks.”'],
      [8, 'She takes off her spectacles, which makes her look like a different owl. “His name was Arthur Pell. A clerk, like you. In 1827 he went upstairs to see Lord Decimus about a promotion, and he has not come down. His card must be in the Archive, under P. Would you… find it for me?”', 'pell'],
    ],
    wobbler: [
      [4, '“I eat at my desk so that nobody can ask me anything. It does not work, as you see.” He brushes crumbs off a patent.'],
      [6, '“In 1811 I invented a self-buttering toaster. Class four, mechanical. They refused it. I came to work here to find out why, and I never did.” He looks at you over his eyeshade. “That engineer of yours. Doyce. Did he get it?”', 'doyceAsk'],
      [8, '“Look here. Mole to man. Come whenever you like — I shall be eating, but I shall sign. Luncheon is a state of mind.”', 'wobblerAnyHour'],
    ],
    sprodgkin: [
      [4, '“Exactness, young man. My father was out by sevenpence, once. They put him in the Marshalsea for it. He died there, sevenpence short.”'],
      [6, '“Dorrit? William Dorrit? I knew him, through the bars, before I had whiskers. He used to give the children ha’pennies he did not have.”'],
      [8, '“If you are ever short at the week’s end… I keep a little float. Nobody needs to know. To the penny, mind.”', 'loan'],
    ],
    snagsby: [
      [4, '“My little woman reads every letter that passes through this room, at home, by candlelight. Every one. Not to put too fine a point upon it, I am frightened of her.”'],
      [6, '“There is a boy, Jo, who sweeps a crossing near Chancery Lane. I give him half a crown when she isn’t looking. He calls me Mr Sangsby. I have never corrected him.”'],
      [8, '“You are a good young man. I have not said that to anybody in this building in eleven years.” He looks quickly at the door. “Mind Mr Barnacle. He keeps a little book.”'],
    ],
  };

  // things in the rooms you can look at (screen rectangles, 1440 × 640)
  const PROPS = {
    archive: [
      { x: 552, y: 140, w: 226, h: 300, name: 'Statutes at Large', text: 'Every law of England since 1225, in four hundred calf-bound volumes with gilt spines. Volume CCXII is missing; a slip in its place says <i>Borrowed — T. Barnacle — 1809</i>. Nobody here has ever opened one. The Office runs on its own Manual.' },
      { x: 612, y: 440, w: 106, h: 120, name: 'The lectern', text: 'Chained to the lectern: <i>The Clerk’s Manual, London, 1792</i>. It is open at § 101: <i>Nothing in this Manual shall be construed as requiring anything to be done.</i> (Press B to read it whenever you like.)', manual: true },
    ],
    wc: [
      { x: 698, y: 180, w: 104, h: 120, name: 'The mirror', text: 'A cracked mirror. A nervous young man in a bowler looks back at you, then over his shoulder, exactly as you do.' },
    ],
    stationery: [
      { x: 860, y: 140, w: 70, h: 400, name: 'The ladder', text: 'For reaching the top shelf, where the forms nobody needs are kept. It has a label: <i>Not to be used.</i>' },
    ],
    quill: [
      { x: 300, y: 240, w: 180, h: 270, name: 'Card index', text: 'Two hundred and fifty-six little drawers, every one labelled in the same small hand. One is pulled out. The cards in it are not, you notice, in order, and you can feel that this is costing her something.' },
      { x: 598, y: 436, w: 72, h: 50, name: 'Tea tin and saucer', text: 'A blue tin: <i>Finest China, Twining & Co., the Strand</i>. Beside it, a saucer of lemon slices cut paper-thin, and no sugar bowl anywhere. A note on the lid in her hand: <i>weak — 2 minutes — NOT 3</i>.', tea: 'quill' },
      { x: 798, y: 430, w: 56, h: 56, name: 'Glass dome', text: 'A violet, pressed flat and faded to grey, under a little glass dome. On the base, scratched with a pin: <i>A.P. 1827</i>.' },
      { x: 600, y: 140, w: 84, h: 96, name: 'Sampler', text: 'A needlework sampler: <i>A place for everything, and everything in its place</i>. One stitch in “place” has been unpicked and redone, more neatly.' },
    ],
    cashier: [
      { x: 330, y: 340, w: 130, h: 176, name: 'The safe', text: '<i>Chubb & Son.</i> Mr Sprodgkin keeps the key on a chain round his neck and the chain on a second chain. On the door, a card: <i>Fees are payable in advance, in coin, exactly.</i>' },
      { x: 598, y: 436, w: 72, h: 50, name: 'Mug and milk jug', text: 'A heavy mug lettered <i>STRONG</i>, stained dark as a boot. A milk jug, recently used. The sugar bowl has a label: <i>NOT FOR USE</i>.', tea: 'sprodgkin' },
      { x: 798, y: 430, w: 56, h: 56, name: 'Portrait and pennies', text: 'A small portrait of a worried man with the same whiskers. In front of it, seven pennies in a neat column. They are dusted daily.' },
      { x: 600, y: 160, w: 90, h: 44, name: 'Framed motto', text: 'A single word, framed: <i>EXACTLY.</i> The full stop is larger than strictly necessary.' },
    ],
    post: [
      { x: 300, y: 150, w: 270, h: 230, name: 'Pigeonholes', text: 'Thirty holes, A to Z, with four left over for <i>Doubtful</i>, <i>Foreign</i>, <i>Mrs Snagsby</i> and <i>Not To Be Opened</i>. The last one is full.' },
      { x: 598, y: 436, w: 72, h: 50, name: 'Cup, jug and sugar', text: 'A dainty flowered cup, too small for a badger, with a splash of milk. Exactly one lump of sugar on the saucer, as if counted out by someone else.', tea: 'snagsby' },
      { x: 798, y: 430, w: 56, h: 56, name: 'Oval portrait', text: 'A lady in a tight bonnet, glaring out of an oval frame. On the back: <i>To Mr S., so that you remember. — Mrs S.</i>' },
      { x: 640, y: 150, w: 80, h: 64, name: 'A child’s drawing', text: 'A stick figure with a broom, and a big one with a kind face. Underneath, in careful capitals: <i>MR SANGSBY</i>. It is pinned up crooked, with great care.' },
    ],
    wobbler: [
      { x: 340, y: 470, w: 80, h: 70, name: 'A model engine', text: 'A little brass engine on a board, with a note tied to it: <i>D. Doyce — returned with thanks — REFUSED</i>. Mr Wobbler kept it. He oils it on Fridays.' },
      { x: 598, y: 436, w: 72, h: 50, name: 'Mug and sugar', text: 'An enormous brown mug, never quite washed. Two sugar lumps waiting beside it, and the cold skin of a very strong, very milky tea.', tea: 'wobbler' },
      { x: 798, y: 430, w: 56, h: 56, name: 'Model toaster', text: 'A tin model of a toaster with two slots and a small butter reservoir. It has been mended many times.' },
      { x: 640, y: 140, w: 96, h: 74, name: 'Patent drawing', text: '<i>Self-Buttering Toaster, Patent applied 1811.</i> Across it, in red: <i>REFUSED</i>. He has framed the refusal.' },
    ],
    hound: [
      { x: 300, y: 350, w: 150, h: 180, name: 'His armchair', text: 'Forty years of Mr Tuttle have made a hollow in it the exact shape of Mr Tuttle. There is a dog-hair antimacassar, and a dent where a biscuit tin usually sits.' },
      { x: 598, y: 436, w: 72, h: 50, name: 'Gold watch', text: 'A gold watch, engraved: <i>H. Tuttle, for forty years of faithful service</i>. It has stopped. He has not wound it since they gave it to him.' },
      { x: 798, y: 430, w: 56, h: 56, name: 'Biscuit tin', text: 'Dog biscuits. Half gone. You decide not to ask.' },
      { x: 600, y: 150, w: 100, h: 70, name: 'Certificate', text: '<i>Forty Years of Faithful Service.</i> The dates are wrong by a whole decade. Nobody has ever corrected them, least of all Mr Tuttle.' },
    ],
    office: [
      { x: 660, y: 456, w: 58, h: 32, name: 'Letter from home', text: 'In your wife’s hand: <i>Coal nearly out. The landlord came again. Don’t worry. — L.</i> Underneath, in a child’s scrawl, a drawing of a man in a bowler hat, very tall.' },
    ],
    tea: [
      { x: 310, y: 150, w: 290, h: 50, name: 'Five teapots', text: 'Five teapots on one shelf. Nobody may use anyone else’s. The white one belongs to the Office and is used by nobody, as a matter of principle.' },
      { x: 316, y: 228, w: 290, h: 66, name: 'Four tea tins', text: 'Four tins, labelled in four hands. <i>Mine — Q.</i> (China) · <i>W.</i> (Assam, a great deal of it) · <i>NOT TO BE TOUCHED — S.</i> (Ceylon, padlocked) · and a little paper twist marked <i>Snagsby, with thanks to Mrs S. for permission</i>.' },
    ],
    waiting: [
      { x: 400, y: 200, w: 110, h: 80, name: 'Now Serving', text: '<i>NOW SERVING Nº 4.</i> Underneath, in pencil: <i>since 1822</i>. Mr Doyce holds ticket Nº 4,117.' },
      { x: 620, y: 100, w: 200, h: 70, name: 'Notice', text: '<i>Petitioners will kindly wait.</i> Below, a smaller card: <i>Petitioners will kindly not die while waiting. — By Order.</i>' },
    ],
  };

  // conversations: three kinds of topic, prepared replies, each colleague liking a different tone
  const TASTE = {
    quill: { proper: 1, honest: 1, warm: 0, dry: 0, gossip: -1 },
    wobbler: { dry: 1, proper: 0, honest: 0, gossip: 0, warm: -1 },
    sprodgkin: { proper: 1, dry: 1, honest: 1, warm: 0, gossip: -1 },
    snagsby: { warm: 1, gossip: 1, honest: 1, proper: 0, dry: 0 },
  };
  const REACT = {
    quill: { like: ['“Precisely.” She makes a small note, which may be about you.', '“How refreshing. A young person with manners.”'], meh: ['“Hm.”', 'She blots something that did not need blotting.'], dislike: ['“We do not <i>gossip</i> in Records.” The temperature drops.', '“I beg your pardon?”'] },
    wobbler: { like: ['“Ha.” A crumb falls. It may have been a laugh.', '“Yes. Quite.” He looks almost pleased that it is over.'], meh: ['He chews.', '“Mm.”'], dislike: ['“Please don’t be kind to me while I am eating.”', 'He turns a page very loudly.'] },
    sprodgkin: { like: ['“Exactly so.”', '“Good. Short and correct.”'], meh: ['He counts something under his breath.', '“If you say so.”'], dislike: ['“That is hearsay. Hearsay is not legal tender.”', '“I do not deal in rumour, young man.”'] },
    snagsby: { like: ['“Oh, my dear, yes!” He beams, then checks the door.', '“That’s it, that’s just it, not to put too fine a point upon it.”'], meh: ['“Ah. Yes. Quite.”', 'He coughs behind his paw, uncertain.'], dislike: ['“Oh. Oh dear.”', 'He looks hurt, then pretends not to.'] },
  };
  const REPLIES = {
    weather: [['proper', '“One must expect it, in December.”'], ['warm', '“Have you a good coat for the walk home?”'], ['dry', '“Ideal weather for an office.”']],
    small: [['warm', '“Do tell me more.”'], ['gossip', '“Speaking of which — have you heard about Mr Barnacle?”'], ['proper', '“Quite so.”'], ['dry', '“Mm.”']],
    about: [['honest', '“I am doing my best. Truly.”'], ['proper', '“I hope I have given no cause for complaint.”'], ['dry', '“One does what one can.”']],
  };
  const TOPICS = {
    quill: {
      weather: ['“Fog again. It gets into the cards. They curl.”', '“It has rained every Tuesday since 1809. I keep a note.”', '“Cold. My chilblains are in Records’ best tradition: chronic and undocumented.”'],
      small: ['“Mr Sprodgkin borrowed my paper-knife in 1823. I have not asked for it back. I am waiting for him to remember.”', '“Mr Wobbler is a gentleman. He has never once spoken to me. One appreciates that.”', '“Lord Decimus came down once, in 1831. He asked where the stairs were.”'],
    },
    wobbler: {
      weather: ['“Rain. Good. Keeps people at home. Fewer patents.”', '“Fog. I like fog. Nobody can see you eat.”', '“Cold. Toast would help. Toast always helps.”'],
      small: ['“Sandwiches are the perfect form. Everything inside, nothing showing.”', '“Miss Quill is the only person in this building who never asks me anything. I am devoted to her. I have never told her.”', '“Sprodgkin owes me fourpence. He knows. I know. We do not speak of it.”'],
    },
    sprodgkin: {
      weather: ['“Wet. Coal is up a farthing. I noticed.”', '“Fog. People lose things in fog. Then they come here to report them, and pay a fee.”', '“Cold enough to count your breath. I did. Fourteen to the minute.”'],
      small: ['“Mr Wobbler believes I owe him fourpence. I owe him threepence ha’penny. He has never asked for it, so it compounds in my favour.”', '“Miss Quill and I do not speak, on account of a paper-knife. She knows what she did.”', '“The Marshalsea has a very fine wall. Very fine. My father counted the bricks.”'],
    },
    snagsby: {
      weather: ['“My little woman says the rain is a judgement. On whom, she doesn’t say. On me, I fancy.”', '“Fog! The crossing-sweepers will be busy. Jo will be out in it.”', '“Bitter, bitter cold. I put an extra lump in my tea. Don’t tell.”'],
      small: ['“Did you know Miss Quill was engaged, once? I couldn’t possibly say to whom.”', '“Mr Barnacle keeps a little book. Black. I’ve seen my name in it, upside down.”', '“Mr Tuttle used to bring me humbugs. Nobody brings me humbugs now.”'],
    },
  };
  // things a colleague may have to say about you: first matching line wins
  const ABOUT = [
    [(S, w) => S.debts.some(d => d.who === w && !d.paid), '“About our little arrangement. I have not forgotten. Neither, I trust, have you.”'],
    [(S, w) => S.flags.betrayed && w !== 'snagsby', '“They say Mr Snagsby was transferred. They say somebody signed something. I do not listen to what they say.”'],
    [(S, w) => S.susp >= 5, '“Mr Barnacle asked about you this morning. What you carry. Where you go. I said I had not noticed.”'],
    [(S, w) => w === 'snagsby' && S.flags.joHidden, '“Jo says the Copying Room is the warmest place he ever slept. He says you’re a toff. He means it kindly.”'],
    [(S, w) => w === 'wobbler' && S.cases.doyce.status === 'done', '“That engineer, Doyce, wrote to thank the Office. Nobody knew what to do with the letter. I have it in my drawer.”'],
    [(S, w) => w === 'quill' && S.flags.pellDone, '“You are the only person in forty years who has gone to the Archive for me. I have filed that, too.”'],
    [(S, w) => w === 'sprodgkin' && S.flags.loan === 1, '“Five shillings, Friday. I mention it only because I mention everything.”'],
    [(S, w) => S.debts.some(d => d.paid), '“People say you are a young man who can be <i>reasoned with</i>. I say nothing.”'],
    [(S, w) => S.day <= 4, '“You are new. New ones either leave in a week, or stay for ever. Which are you?”'],
  ];

  // ---------------------------------------------------------------- The Clerk's Manual, 1792
  // kind: obstruct (for morning files: attr it applies to) · loophole (cite in a room for a file) · flavour
  const MANUAL = [
    { p: 3, title: 'Of Commas', text: 'Any petition whose date wants a comma between the day and the year shall be returned to the petitioner for correction.', kind: 'obstruct', attr: 'nocomma' },
    { p: 7, title: 'Of Things Unclaimed', text: 'Persons, articles or livestock left unclaimed for seven years or more are Lost Property, and may be returned to whosoever found them, without further consent.', kind: 'loophole', room: 'quill', tip: 'lostprop', needs: ['PET_S_OK'] },
    { p: 11, title: 'Of Pencil', text: 'A petition written in pencil is no petition, and shall be treated as a draft.', kind: 'obstruct', attr: 'pencil' },
    { p: 14, title: 'Of Improvements', text: 'An improvement to an existing machine requires no search of prior art.', kind: 'loophole', room: 'quill', tip: 'improvement', needs: ['PET_D_OK'] },
    { p: 19, title: 'Of Two Departments', text: 'A matter touching two departments shall be referred to a third, for its opinion.', kind: 'obstruct', attr: 'twodept' },
    { p: 23, title: 'Of the Unsigned', text: 'An unsigned petition shall be held until its author can be identified, by himself.', kind: 'obstruct', attr: 'unsigned' },
    { p: 31, title: 'Of Settlement', text: 'A person who can show no parish shall be certified as of no parish, which is itself a parish for the purposes of this Office.', kind: 'flavour' },
    { p: 40, title: 'Of the Archive', text: 'Any file whatsoever may, at the clerk’s discretion, be deposited in the Archive for review in twenty years. (The Archive receives one such file a day.)', kind: 'obstruct', attr: '*' },
    { p: 52, title: 'Of Fees for Minors', text: 'The fee for a licence may be waived for a minor of good character, upon a written reference being shown.', kind: 'loophole', room: 'cashier', tip: 'waiver', needs: ['REF_J'] },
    { p: 57, title: 'Of the Hour', text: 'Petitions received after four o’clock are deemed received in the following quarter.', kind: 'obstruct', attr: 'late' },
    { p: 88, title: 'Of Old Debts', text: 'Debts older than twenty years are deemed compounded at one shilling in the pound, and require no reply from the creditor.', kind: 'loophole', room: 'cashier', tip: 'compound', needs: ['STMT'] },
    { p: 60, title: 'Of Addresses', text: 'Every petition shall be addressed to the Circumlocution Office, which alone is competent to refuse it.', kind: 'flavour' },
    { p: 62, title: 'Of Numbers', text: 'An age, or a number of years, shall be written in words. Figures are for the Treasury.', kind: 'flavour' },
    { p: 64, title: 'Of Relations', text: 'A petitioner shall state exactly how he, or she, is related to the person petitioned for. Approximately is not a relation.', kind: 'flavour' },
    { p: 101, title: 'General', text: 'Nothing in this Manual shall be construed as requiring anything to be done.', kind: 'flavour' },
  ];

  // ---------------------------------------------------------------- morning files: small petitions, every day
  // fields: shown on the card; attrs: the flaws a paragraph can catch; ally: who becomes a friend if you approve it; clue: part of the scandal
  const FILES = [
    { id: 'pump', day: 1, from: 'Mrs Plornish, Bleeding Heart Yard', ask: 'That the Yard’s pump, broken since Lady Day, be mended. Twelve families drink from it.', date: 'March 25 1826', ink: 'ink', to: 'Board of Works', sig: 'Sally Plornish (her mark)', rec: '10.15 a.m.', attrs: ['nocomma'], ally: 'plornish', heart: true },
    { id: 'baptist', day: 1, from: 'Mr John Baptist Cavalletto', ask: 'Leave to carve small wooden figures and sell them at Covent Garden.', date: '2 December, 1826', ink: 'pencil', to: 'Licensing', sig: 'J. B. Cavalletto', rec: '11.40 a.m.', attrs: ['pencil'] },
    { id: 'merdle1', day: 2, from: 'Mr Merdle, Harley Street', ask: 'Extension of the charter of Merdle’s Bank for a further twenty years. Guarantor: Lord Decimus Tite Barnacle.', date: '1 December, 1826', ink: 'ink', to: 'Treasury', sig: 'Merdle', rec: '10.02 a.m.', attrs: [], clue: 'merdle', clueText: 'Merdle’s Bank is guaranteed by Lord Decimus Tite Barnacle himself.' , gain: 3, gainWhy: 'Harley Street sends a “seasonal gratuity” to clerks who are quick with Mr Merdle’s papers', harm: 'Half the Yard keeps its savings at Merdle’s. Twenty more years of a bank nobody inspects.', whisper: ['quill', '“Merdle’s? File it and say nothing. Clerks who are quick with his papers find three shillings in an envelope at Christmas. My sister’s savings are in that bank, mind. All of them.”'] },
    { id: 'quinine', day: 2, from: 'Mr Bangham, chemist, Southwark', ask: 'Licence to sell quinine at cost to the poor of the parish.', date: '30 November, 1826', ink: 'ink', to: 'Licensing and the Board of Health', sig: 'R. Bangham', rec: '2.10 p.m.', attrs: ['twodept'], ally: 'bangham', heart: true },
    { id: 'casby', day: 3, from: 'Mr Pancks, rent collector', ask: 'A copy of the register of Mr Casby’s properties, “for private research”.', date: '3 December, 1826', ink: 'ink', to: 'Records', sig: '', rec: '10.50 a.m.', attrs: ['unsigned'], ally: 'pancks', clue: 'casby', clueText: 'Mr Casby’s houses are mortgaged to Merdle’s Bank. So, it seems, is half of London.' },
    { id: 'cousin', day: 3, from: 'Mr Ferdinand Barnacle', ask: 'A pension of £400 a year “for services in the Bank Inspection Department”.', date: '1 December, 1826', ink: 'ink', to: 'Treasury', sig: 'F. Barnacle', rec: '10.00 a.m.', attrs: [], clue: 'cousin', clueText: 'The Bank Inspection Department is run by a Barnacle cousin, who has never inspected anything.', barnacle: true , whisper: ['snagsby', '“Four hundred a year, for inspecting banks. He has never inspected a bank. Obstruct it and they will notice upstairs; approve it and Mr Barnacle will love you.”'] },
    { id: 'widow', day: 3, from: 'Mrs Gowan, widow', ask: 'Her late husband’s army pension, owed since 1815.', date: 'June 18 1815', ink: 'ink', to: 'War Office and Treasury', sig: 'H. Gowan', rec: '4.20 p.m.', attrs: ['nocomma', 'twodept', 'late'], heart: true },
    { id: 'chivery', day: 4, from: 'Mr Chivery, turnkey, Marshalsea', ask: 'Leave to retire, after thirty years at the lock.', date: '4 December, 1826', ink: 'ink', to: 'Prisons', sig: 'J. Chivery', rec: '10.30 a.m.', attrs: [], ally: 'chivery' },
    { id: 'crossing', day: 4, from: 'Inhabitants of Chancery Lane', ask: 'That the crossing at Chancery Lane be paved, so that it need not be swept.', date: '1 December, 1826', ink: 'ink', to: 'Board of Works and the Parish', sig: '27 signatures', rec: '11.00 a.m.', attrs: ['twodept'], note: 'If it is paved, Jo loses his crossing.' },
    { id: 'flora', day: 5, from: 'Mrs Flora Finching', ask: 'A complaint about a lamp-post, a gentleman, and (at some length) the general state of things.', date: '5 December, 1826', ink: 'pencil', to: 'Board of Works', sig: 'F. F.', rec: '3.55 p.m.', attrs: ['pencil'] },
    { id: 'merdle2', day: 6, from: 'Bank Inspection Department', ask: 'Annual report: Merdle’s Bank found “in excellent order”. For filing.', date: '6 December, 1826', ink: 'ink', to: 'Records', sig: 'F. Barnacle', rec: '9.58 a.m.', attrs: [], clue: 'report', clueText: 'The inspector who passed Merdle’s Bank is the cousin who wants the pension. The bank has not been inspected since 1819.', barnacle: true , whisper: ['snagsby', '“Excellent order, it says. Inspected by Mr Ferdinand Barnacle, who wants the pension. Not to put too fine a point upon it: an inspector inspecting himself.”'] },
    { id: 'rugg', day: 7, from: 'Mr Rugg, debt collector', ask: 'Licence to collect debts on behalf of Merdle’s Bank, “with all usual firmness”.', date: 'December 7 1826', ink: 'ink', to: 'Licensing', sig: 'Rugg', rec: '10.20 a.m.', attrs: ['nocomma'] , whisper: ['quill', '“Mr Rugg collects for Merdle’s. “All usual firmness” means he takes the furniture. The date has no comma, if you are looking for a reason.”'] },
    { id: 'school', day: 8, from: 'Ragged School, Field Lane', ask: 'Use of an empty room for evening lessons. They have a candle already.', date: '8 December, 1826', ink: 'pencil', to: 'Board of Works', sig: 'The Teachers', rec: '1.40 p.m.', attrs: ['pencil'], heart: true },
    { id: 'general', day: 9, from: 'Mrs General', ask: 'That the varnish on the Office railings be renewed, it being “unrefined”.', date: '9 December, 1826', ink: 'ink', to: 'Board of Works', sig: 'Mrs General', rec: '4.05 p.m.', attrs: ['late'] },
    { id: 'merdle3', day: 10, from: 'Mr Merdle', ask: 'That the Office deposit its own funds with Merdle’s Bank, at four per cent.', date: '10 December, 1826', ink: 'ink', to: 'Treasury', sig: 'Merdle', rec: '10.00 a.m.', attrs: [], clue: 'deposit', clueText: 'Merdle wants the Office’s own money. Lord Decimus has already said yes.' , gain: 3, gainWhy: 'Another envelope from Harley Street', harm: 'The Office’s own money, and the pensions paid out of it, go into Merdle’s Bank.', whisper: ['quill', '“If the Office’s money goes in, Lord Decimus can never let it fail. Or so they say. If it fails anyway, every widow on our books goes with it.”'] },
    { id: 'orphans', day: 11, from: 'Foundling Hospital', ask: 'Coal for the winter for the infants’ ward.', date: 'December 11 1826', ink: 'ink', to: 'Treasury and the Parish', sig: 'The Governors', rec: '11.30 a.m.', attrs: ['nocomma', 'twodept'], heart: true },
    { id: 'clock', day: 12, from: 'Mr Daniel Doyce', ask: 'Leave to repair the Office clock without charge. It has been wrong since 1802.', date: '12 December, 1826', ink: 'ink', to: 'Board of Works', sig: 'D. Doyce', rec: '10.00 a.m.', attrs: [] },
  ];
  const ALLIES = {
    plornish: { name: 'The Plornishes', what: 'Every Friday Mrs Plornish leaves a loaf and two shillings’ worth of kindness on your step. (+2s a week)' },
    bangham: { name: 'Mr Bangham, chemist', what: 'Medicine at cost for your family, should it ever be needed.' },
    pancks: { name: 'Mr Pancks', what: 'A note each morning telling you where Mr Barnacle will come down the stairs.' },
    chivery: { name: 'Mr Chivery, turnkey', what: 'Can bring the Marshalsea’s own book of creditors to the Waiting Room.' },
    doyce: { name: 'Mr Doyce, engineer', what: 'Mended your watch: you can see which room Mr Barnacle is heading for.' },
    jo: { name: 'Jo', what: 'Hears Mr Barnacle’s boots long before you do: earlier warning in rooms.' },
  };

  // ------------------------------------------------ the evening paper: what became of what you did
  const NEWS = {
    files: {
      pump: { obs: ['BLEEDING HEART YARD STILL DRY', 'Twelve families of the Yard carried water from Holborn again today. Their petition for a new pump was returned by the Circumlocution Office, our correspondent learns, for want of a comma.'],
              app: ['A PUMP IS MENDED', 'Workmen of the Board of Works appeared in Bleeding Heart Yard this afternoon, to general astonishment. Mrs Plornish is said to have wept, and then to have made tea for everybody.'] },
      baptist: { obs: ['NO CARVINGS AT COVENT GARDEN', 'An Italian carver of small wooden figures has been told that his application, being in pencil, does not exist. He is learning English from the reply.'],
                 app: ['WOODEN FIGURES AT COVENT GARDEN', 'A cheerful Italian, Signor Cavalletto, has set up a tray of little carved dogs by the flower market. They are selling well.'] },
      quinine: { obs: ['FEVER IN SOUTHWARK', 'Mr Bangham, chemist, was refused leave to sell quinine at cost; the matter has been referred to a third department. Three children of the parish are reported ill.'],
                 app: ['QUININE AT COST', 'A Southwark chemist will sell quinine to the poor at what it costs him. The Board of Health is said to be looking into how this was allowed.'] },
      casby: { obs: ['MR CASBY’S AFFAIRS REMAIN PRIVATE', 'A request for the register of Mr Casby’s properties has been held, the request being unsigned.'],
               app: ['A RENT COLLECTOR TAKES NOTES', 'Mr Pancks, collector of rents for Mr Casby, has been seen in Records with a great many papers and an expression our correspondent describes as “steam-engine-like”.'] },
      cousin: { obs: ['A BARNACLE PENSION DELAYED', 'Surprise in Grosvenor Square: a pension for Mr Ferdinand Barnacle has been returned by a junior clerk. Nobody upstairs can remember this happening before.'],
                app: ['£400 A YEAR FOR INSPECTING', 'Mr Ferdinand Barnacle has been granted a pension for his services in the Bank Inspection Department, where he has inspected nothing since 1819.'] },
      widow: { obs: ['A WIDOW WAITS ANOTHER QUARTER', 'Mrs Gowan, whose husband fell at Waterloo, has been told her pension petition was received after four o’clock. Of the eleventh year.'],
               app: ['WATERLOO PENSION PAID — ELEVEN YEARS LATE', 'Mrs Gowan has received her late husband’s army pension. She bought a new bonnet and, she says, a very good dinner.'] },
      chivery: { obs: ['TURNKEY KEPT AT HIS LOCK', 'Mr Chivery of the Marshalsea, thirty years a turnkey, has been refused leave to retire. He took it, our reporter says, “quite well”.'],
                 app: ['A TURNKEY RETIRES', 'Mr Chivery has handed his keys to his son, John, who intends to write poetry about them.'] },
      crossing: { obs: ['CHANCERY LANE CROSSING STAYS MUDDY', 'The paving of the Chancery Lane crossing has been referred to a third department. The boy who sweeps it was seen to grin.'],
                  app: ['CHANCERY LANE TO BE PAVED', 'The crossing at Chancery Lane is to be paved. The boy who swept it has been told to move on.'] },
      merdle3: { app: ['OFFICE FUNDS TO MERDLE’S BANK', 'The Circumlocution Office is to deposit its own funds with Merdle’s Bank. Lord Decimus called it “a mark of confidence”.'] },
      orphans: { obs: ['NO COAL FOR THE FOUNDLINGS', 'The Foundling Hospital’s request for winter coal has been referred to a third department.'], app: ['COAL FOR THE FOUNDLINGS', 'Twelve sacks of coal were delivered to the Foundling Hospital today. The infants’ ward is warm.'] },
      school: { obs: ['NO CANDLE IN FIELD LANE', 'The Ragged School’s petition for an empty room, being in pencil, has been treated as a draft.'], app: ['EVENING LESSONS IN FIELD LANE', 'The Ragged School will teach in an empty room of the Board of Works. Forty boys came on the first night.'] },
    },
    generic: { obs: (f) => ['A PETITION RETURNED', `${f.from}: “${f.ask}” The Circumlocution Office has returned it, as is its custom.`], app: (f) => ['A PETITION GRANTED', `${f.from}: “${f.ask}” Granted, to the surprise of everyone, the petitioner most of all.`] },
    cases: {
      doyce: { done: ['AN ENGINEER’S PATENT — AFTER TWELVE YEARS', 'Mr Daniel Doyce has his patent at last. “I had begun to think,” he told us, “that I had invented the waiting.”'], failed: ['DOYCE GIVES UP', 'Mr Daniel Doyce, engineer, has taken his invention abroad, where it was granted in a week.'] },
      jo: { done: ['A CROSSING-SWEEPER MAY STAY', 'Jo, who sweeps the crossing at Tom-all-Alone’s, holds a licence to remain. He has been seen showing it to a policeman, upside down.'], failed: ['MOVED ON', 'The boy Jo was moved on from his crossing again today. Nobody knows where to.'] },
      smike: { done: ['A YORKSHIRE BOY SET FREE', 'Mr Nicholas Nickleby has the guardianship of the young man called Smike. Mr Squeers of Dotheboys Hall is said to be “wild”.'], failed: ['BACK TO DOTHEBOYS HALL', 'A young man called Smike was taken back to a school in Yorkshire today.'] },
      dorrit: { done: ['THE FATHER OF THE MARSHALSEA RELEASED', 'Mr William Dorrit has walked out of the Marshalsea after twenty-three years. His daughter walked behind him, carrying everything.'], failed: ['STILL IN THE MARSHALSEA', 'Mr Dorrit remains a prisoner for debt. His daughter came to the Office again today, and went away again.'] },
    },
    flags: {
      joHidden: ['A WARM NIGHT FOR A SWEEPER', 'A sickly crossing-sweeper was given shelter last night “by a kind person in a public building”, our informant would say no more.'],
      squeersBribe: ['A PETITION LOST', 'Mr Squeers of Dotheboys Hall reports that “the law has been very good to a poor schoolmaster”.'],
      squeersRefused: ['SCHOOLMASTER’S COMPLAINT', 'Mr Wackford Squeers has complained to the Circumlocution Office of “a very insolent young person” in its employ.'],
      betrayed: ['A POST CLERK TRANSFERRED', 'Mr Snagsby of the Post Room has been sent to the Dead Letter Office, “for irregularities”. His little woman is said to be inconsolable, and loud.'],
      leaked: ['QUESTIONS ABOUT MERDLE’S BANK', 'A correspondent of this paper has seen papers suggesting that Merdle’s Bank has not been inspected since 1819. The Bank says this is “absurd”.'],
    },
    daily: [
      ['MERDLE’S BANK PAYS TWELVE PER CENT', 'Shares in Merdle’s Bank rose again. “Mr Merdle,” said a lady at a dinner, “is the man of the age.”'],
      ['FOG', 'A fog of the yellow kind lay on the river all day. Three cabs went into the Thames at Blackfriars; all were recovered, with their horses.'],
      ['THE OFFICE CLOCK', 'The clock of the Circumlocution Office, wrong since 1802, was today wrong by a further four minutes.'],
      ['MERDLE’S BANK BUYS A RAILWAY', 'Merdle’s Bank has bought a railway that is not yet built, in a county not yet chosen.'],
      ['ADVERTISEMENT', 'DR. HOBB’S PILLS cure Melancholy, Fever, and Clerkship. 1s 1½d the box, at all chemists.'],
      ['COAL DEARER', 'Coal is up a penny the hundredweight. The poor are advised to keep warm.'],
      ['MERDLE’S BANK — A FEW QUESTIONS', 'Some small depositors have asked for their money back. They have been asked to put their request in writing, to the Circumlocution Office.'],
      ['ADVERTISEMENT', 'LOST, in the Strand: a petition, eleven years old, well thumbed. Reward if returned to Mrs Gowan.'],
      ['SNOW', 'The first snow of the winter. The crossing-sweepers did well.'],
      ['MR MERDLE DINES WITH LORD DECIMUS', 'Mr Merdle dined last night with Lord Decimus Tite Barnacle. Neither spoke, which is said to show great understanding.'],
      ['THE MARSHALSEA', 'The Marshalsea debtors’ prison received eleven new guests this week. It has room for all of them, and none.'],
      ['MERDLE’S BANK', 'The Bank declared a dividend of fifteen per cent, and a ball.'],
    ],
  };
  return { NEWS, MANUAL, FILES, ALLIES, PROPS, TASTE, REACT, REPLIES, TOPICS, ABOUT, ARCS, TIPS, FACES, ROOMS, PEOPLE, DOCS, CASES, ACTIONS: A, PETITIONS, COPIES };
})();
