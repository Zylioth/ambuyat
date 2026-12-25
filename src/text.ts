import type { BadgeId } from './rules.ts'
import type { Hint, Verdict } from './dishes/ambuyat/sim.ts'

type CacahHint = 'chilli' | 'chilliMore' | 'chilliEnough' | 'chilliMuch' | 'pound' | 'mix' | 'lime' | 'limeMuch' | 'wind' | 'windMore' | 'windGood' | 'windMuch' | 'windFast' | 'dip' | 'dipGood' | 'dipMuch'
type SideFault = 'bland' | 'spicy' | 'sour' | 'small' | 'drip' | 'dry' | 'soggy'

export type Lang = 'en' | 'ms'
/** Each one is also the name of a recording in assets/voice. */
export type Scold = 'palui' | 'bida' | 'lului' | 'babal' | 'palis'
export type DishId = 'ambuyat' | 'wajid' | 'panggang' | 'penyaram'

type Text = {
  home: { best: string; notYet: string; soon: string }
  dishes: Record<DishId, string>
  /** What nenek shouts at a 1-star dish. */
  scold: Record<Scold, string>
  board: Record<DishId, string>
  nameFaults: Record<'length' | 'letters' | 'rude' | 'taken', string>
  badges: Record<BadgeId, [name: string, how: string]>
  ui: Record<'badges' | 'won' | 'notWon' | 'secret' | 'secretNote' | 'newBadge' | 'share' | 'savePicture' | 'noShare' | 'dare' | 'dareBad' | 'shareText' | 'board' | 'overall' | 'week' | 'ever' | 'emptyBoard' | 'noBoard' | 'nickname' | 'joinNote' | 'join' | 'save' | 'rename' | 'remove' | 'leaveAsk' | 'leaveWarn' | 'placed' | 'pause' | 'paused' | 'resume' | 'settings' | 'done' | 'music' | 'river' | 'cooking' | 'voice' | 'wait' | 'play' | 'back' | 'menu' | 'restart' | 'sound' | 'language' | 'on' | 'off' | 'again' | 'update' | 'score' | 'time' | 'record' | 'orderScore' | 'orderTime' | 'orderDone' | 'orderPlate' | 'orderMissed' | 'morePlates' | 'plates' | 'platesNote' | 'plateLeft' | 'plateOn' | 'newGame' | 'newGameAsk' | 'newGameWarn' | 'cancel' | 'erase' | 'retry' | 'fullOn' | 'fullOff' | 'addHome' | 'notes' | 'shoo' | 'catHere' | 'catGone' | 'catStole' | 'loading' | 'noWebgl' | 'noDish' | 'stars', string> & { levels: string[]; plateNames: string[] }
  ambuyat: {
    heat: string; water: string; pour: string; potDone: string; addChilli: string; pound: string; spice: string; mixed: string; lime: string; wound: string; lift: string; coated: string
    steps: [string, string, string, string]; stages: [string, string, string, string]
    cheers: Record<'perfect' | 'good', string>
    hints: Record<Hint | CacahHint, string>
    /** With more than one line, nenek says a different one each time. */
    verdicts: Record<Verdict | SideFault, [title: string, nenek: string, ...more: string[]]>
  }
  wajid: Recipe & Record<'pulut' | 'jawa' | 'heat' | 'colour' | 'flame' | 'addRice' | 'coated' | 'wrap' | 'rice', string> & {
    hints: Record<'flame' | 'tooHot' | 'tooCool' | 'dark' | 'brown' | 'stir' | 'cook' | 'fold' | 'stiff' | 'coated' | 'rice' | 'riceFull' | 'foldLeaf' | 'pin', string>
    verdicts: Record<'burnt' | 'pale' | 'patchy' | 'burst' | 'loose' | 'good' | 'perfect', [string, string]>
  }
  panggang: Recipe & Record<'udang' | 'daging' | 'soft' | 'scorch' | 'leafDone' | 'filling' | 'coals' | 'char' | 'fan' | 'serveAll', string> & {
    hints: Record<'leaf' | 'leafHot' | 'leafReady' | 'fill' | 'fillFull' | 'roll' | 'pin' | 'grill' | 'turn' | 'serve' | 'burning' | 'fan', string>
    verdicts: Record<'torn' | 'scorched' | 'leaky' | 'loose' | 'burnt' | 'raw' | 'good' | 'perfect', [string, string]>
  }
  penyaram: Penyaram
}
type Penyaram = Record<'riceFlour' | 'wheatFlour' | 'syrup' | 'smooth' | 'heat' | 'flame' | 'size' | 'colour' | 'puff' | 'lift', string> & {
  steps: [string, string, string]; stages: [string, string, string]
  hints: Record<'full' | 'mix' | 'flame' | 'heating' | 'tooHot' | 'ready' | 'steady' | 'big' | 'splash' | 'wait' | 'golden' | 'dark', string> & { pour: [string, string, string] }
  verdicts: Record<'thin' | 'thick' | 'sticky' | 'flat' | 'cold' | 'hot' | 'lopsided' | 'size' | 'pale' | 'burnt' | 'good' | 'perfect', [string, string]>
}
type Recipe = { question: string; steps: [string, string, string]; stages: [string, string, string] }

/** What nenek says for five stars, whatever the dish. The Malay must match perfect.mp3. */
const PRAISE = { en: 'There, I told you! Now that is delicious!', ms: 'Nah nyangku nyaman hantap bah!' }

const en: Text = {
  home: { best: 'Best', notYet: 'Not cooked yet', soon: 'Coming soon' },
  dishes: { ambuyat: 'Ambuyat', wajid: 'Wajid Temburong', panggang: 'Pulut panggang', penyaram: 'Penyaram' },
  scold: {
    palui: 'Palui! Is this ambuyat or glue?',
    bida: 'Bida banar! Even the cat will not eat it.',
    lului: 'Lului eh! Charcoal tastes better.',
    babal: 'Babal! I told you to stir!',
    palis: 'Palis-palis! Do not feed this to guests.',
  },
  board: { ambuyat: 'Ambuyat', wajid: 'Wajid', panggang: 'Panggang', penyaram: 'Penyaram' },
  nameFaults: { length: 'Use 2 to 14 letters.', letters: 'Use letters and numbers only.', rude: 'Nenek does not like that name.', taken: 'That name is taken.' },
  badges: {
    first: ['First bowl', 'Finish your first dish.'], table: ['Full table', 'Cook every dish.'], stars: ['Five-star cook', 'Get 5 stars on every dish.'], fast: ['Fast hands', 'Ambuyat in 55 seconds, with 4 stars.'],
    points: ['Almost perfect', 'Score 950 on any dish.'], orders: ["Nenek's favourite", 'Finish 7 orders.'], cat: ['Cat chaser', 'Shoo the oyen off the table.'], scolded: ['Palui!', 'Get 1 star. Well done, I suppose.'], allScolds: ['Thick skin', 'Heard every scolding nenek has.'],
  },
  ui: {
    badges: 'Badges', won: 'Won', notWon: 'Not yet', secret: 'Secret badge', secretNote: 'Nenek knows. Nenek will not say.', newBadge: 'New badge: {n}', share: 'Share', savePicture: 'Save picture', noShare: 'Could not share. Try saving the picture.', dare: 'Beat my score!', dareBad: 'Can you do better?', shareText: 'I scored {n} for {dish} in Dapur Nenek. Can you beat me?',
    board: 'Leaderboard', overall: 'Overall', week: 'This week', ever: 'All time', emptyBoard: 'No scores yet. Be the first!', noBoard: 'Could not connect. Try again later.', nickname: 'Nickname', joinNote: 'Pick a nickname to join. Everyone can see it.', join: 'Join', save: 'Save', rename: 'Rename', remove: 'Remove', leaveAsk: 'Leave the leaderboard?', leaveWarn: 'This deletes your nickname and online scores. Your stars stay.', placed: 'No. {n} this week',
    pause: 'Pause', paused: 'Paused', resume: 'Keep cooking', settings: 'Settings', done: 'Done', music: 'Music', river: 'River', cooking: 'Cooking sounds', voice: "Nenek's voice", wait: 'Loading. One moment.',
    play: 'Start cooking', back: 'Back', menu: 'Menu', restart: 'Start over', sound: 'Sound', language: 'Language', on: 'on', off: 'off',
    again: 'Make another', score: 'Score', time: 'Time', record: 'New record!',
    orderScore: 'I want {dish}. Score {n}!', orderTime: 'I want {dish}. 4 stars within {n}!', orderDone: 'Order done!', orderPlate: 'Order done! New plate: {n}.', orderMissed: 'Not yet! {n}', morePlates: 'Order done! {n} more for a new plate.', plates: 'Plates', platesNote: "Finish nenek's orders to win more.", plateLeft: '{n} to go', plateOn: 'In use', plateNames: ['Blue rim', 'Flowers', 'Orange glass', 'Speckled', 'Rooster'],
    newGame: 'Delete my progress', newGameAsk: 'Delete your progress?', newGameWarn: 'This deletes all your stars, scores, plates and badges. You cannot undo it.', cancel: 'Cancel', erase: 'Delete', update: 'New version. Refresh', retry: 'Try again', fullOn: 'Full screen', fullOff: 'Leave full screen', addHome: 'Add to home screen', notes: 'Patch notes', shoo: 'Shoo the cat', catHere: 'Eh, it is that oyen!', catGone: 'There, it ran off!', catStole: 'Oh no, it ate it!',
    loading: 'Loading',
    noWebgl: 'This browser could not start 3D. Try the latest Chrome or Safari.',
    noDish: 'Could not load this dish. Check your internet and try again.',
    stars: '{n} out of 5 stars', levels: ['Off', 'Low', 'Medium', 'High'],
  },
  ambuyat: {
    heat: 'Heat', water: 'Water', pour: 'Pour hot water', potDone: 'Ambuyat is ready', addChilli: 'Add chilli', pound: 'Pound', spice: 'Spice', mixed: 'Mixed', lime: 'Lime', wound: 'On the candas', lift: 'Lift', coated: 'Cacah',
    steps: ['Make cacah', 'Stir', 'Twirl', 'Dip'],
    stages: ['Cacah bowl. Add chilli, tap to pound, drag to mix and hold to squeeze the lime, or use Enter and the arrow keys.', 'Bowl of ambulung. Drag in circles to stir, or hold the left or right arrow key.', 'Candas in the ambuyat. Drag in circles to twirl, or hold the left or right arrow key.', 'Cacah bowl. Hold to dip and let go to lift, or use Enter.'],
    cheers: { perfect: 'Perfect!', good: 'Nice!' },
    hints: {
      chilli: 'Cacah first. Put in the chilli.', chilliMore: 'A bit more chilli.', chilliEnough: 'That will do. Now pound it.', chilliMuch: 'So much chilli!',
      pound: 'Tap the bowl to pound it.', mix: 'Tempoyak is in. Mix it well.', lime: 'Hold to squeeze the lime.', limeMuch: 'Too sour! Let go.',
      wind: 'Twirl the candas in circles.', windMore: 'A bit more.', windGood: 'That is a good bite. Lift it!', windMuch: 'Too big, it will fall!', windFast: 'Slow down, you are splashing it!',
      dip: 'Hold to dip it in the cacah.', dipGood: 'Let go!', dipMuch: 'Too much!',
      start: 'Slide to pour, then stir in circles.',
      stir: 'Keep stirring, or it goes lumpy.',
      pour: 'Not hot enough yet. Pour more.',
      cold: 'It has cooled down. Add hot water.',
      enough: "That's enough water. Stop pouring.",
      fast: 'Slow down, you are splashing it!',
      keep: 'Keep stirring until it turns clear.',
      ready: 'Clear and stretchy. It is ready!',
    },
    verdicts: {
      raw: ['Still raw', 'This is starch water. Hotter, and faster.'],
      runny: ['Too runny', 'Are we eating it or drinking it?'],
      stiff: ['Too stiff', 'I could patch the roof with this. More water.'],
      lumpy: ['Lumpy', 'It has gone lumpy. Stir some more!', 'I found a lump. And its whole family.'],
      messy: ['Half on the table', 'Good ambuyat. Shame the table is eating it.'],
      good: ['Good bowl', 'Not bad. Next time, I sit and you cook.'],
      perfect: ['Just right', PRAISE.en],
      bland: ['Flat cacah', 'Where is the kick? Even the chilli is shy.'],
      spicy: ['Too spicy', 'My ears are smoking.'],
      sour: ['Too sour', 'One sip and my face folded.'],
      small: ['Tiny bite', 'Is that for you or for the ant?'],
      drip: ['Dripping', 'There it goes, onto the mat.'],
      dry: ['Barely dipped', 'You showed it the cacah and ran away.'],
      soggy: ['Drowned in cacah', 'Are you eating or drinking?'],
    },
  },
  wajid: {
    question: 'Which rice?', pulut: 'Beras pulut: big grains', jawa: 'Beras Jawa: fine grains',
    steps: ['Caramel', 'Fold', 'Wrap'],
    stages: ['Wok of coconut milk and sugar. Drag in circles, or hold the left or right arrow key.', 'Wok of rice. Drag to fold it, or hold the left or right arrow key.', 'Nyirik leaf. Hold to add rice and swipe to fold, or use Enter.'],
    heat: 'Heat', colour: 'Colour', flame: 'Flame', addRice: 'Add the rice', coated: 'Coated', wrap: 'Start wrapping', rice: 'Rice',
    hints: {
      flame: 'Turn up the flame and stir.', tooHot: 'Too hot! Lower the flame.', tooCool: 'Turn the flame up a little.',
      dark: 'Getting too dark. Add the rice!', brown: 'Lovely brown. Add the rice.', stir: 'Keep stirring or it will burn.', cook: 'Stir until it turns brown.',
      fold: 'Fold until no white rice is left.', stiff: 'It is getting stiff. Keep folding!', coated: 'All coated. Time to wrap.',
      rice: 'Wajid {n} of 3: hold to add rice.', riceFull: 'Too much! Let go.', foldLeaf: 'Swipe along the dots to fold.', pin: 'Swipe to push the pin through.',
    },
    verdicts: {
      burnt: ['Burnt caramel', 'I smelled that from the jetty.'], pale: ['Too pale', 'This wajid looks unwell. More time on the fire.'],
      patchy: ['White patches', 'Half wajid, half plain rice. Very modern.'], burst: ['Too full', 'The leaf is wearing its belt on the last hole.'],
      loose: ['Loose wrapping', 'Pick it up slowly. No, slower.'], good: ['Good wajid', 'Good. Hide some before your uncle comes.'],
      perfect: ['Straight from Temburong', PRAISE.en],
    },
  },
  panggang: {
    question: 'Which filling?', udang: 'Udang: dried shrimp', daging: 'Daging: spiced beef',
    steps: ['Leaf', 'Roll', 'Grill'],
    stages: ['Banana leaf over a flame. Drag left and right, or use the arrow keys.', 'Rice on a banana leaf. Hold to add filling and swipe up to roll, or use Enter.', 'Five rolls on a grill. Left and right choose, Enter turns, Down serves, Up fans.'],
    soft: 'Softness', scorch: 'Scorched', leafDone: 'Leaf is ready', filling: 'Filling', coals: 'Charcoal', char: 'Char', fan: 'Fan the coals', serveAll: 'Serve all',
    hints: {
      leaf: 'Slide the whole leaf over the flame.', leafHot: 'Careful, it is scorching!', leafReady: 'Soft and shiny. Leaf is ready.',
      fill: 'Hold to add the filling.', fillFull: 'Too much! Let go.', roll: 'Swipe up to roll it.', pin: 'Tap both ends to pin.',
      grill: 'Wait for the grill marks.', turn: 'Tap a roll to turn it.', serve: 'Drag the ready ones to the plate.', burning: 'One is burning! Move it.', fan: 'Coals are dying. Fan them!',
    },
    verdicts: {
      torn: ['Torn leaf', 'You were in a hurry with the leaf. It noticed.'], scorched: ['Scorched leaf', 'Oh no, the leaf is burnt!'],
      leaky: ['Filling everywhere', 'The filling is outside. Interesting.'], loose: ['Loose roll', 'It is unrolling to say hello.'],
      burnt: ['Burnt', 'Good charcoal. Where is the pulut panggang?'], raw: ['Needs more fire', 'Pulut, yes. Panggang, not yet.'],
      good: ['Good panggang', 'Not bad. The neighbours are already at the door.'], perfect: ['Grilled just right', PRAISE.en],
    },
  },
  penyaram: {
    riceFlour: 'Rice flour', wheatFlour: 'Wheat flour', syrup: 'Gula anau', smooth: 'Smooth', heat: 'Oil heat', flame: 'Flame', size: 'Size', colour: 'Colour', puff: 'Puff', lift: 'Lift it out',
    steps: ['Mix', 'Pour', 'Fry'],
    stages: ['Mixing bowl. Hold to pour each ingredient to the line, then drag in circles to mix, or use Enter and the arrow keys.', 'Wok of oil. Turn up the flame, then hold still to pour the batter, or use Enter.', 'Penyaram frying. Tap to spoon hot oil over the middle, or use Enter.'],
    hints: {
      pour: ['Hold to pour the rice flour to the line.', 'Now the wheat flour.', 'Now the gula anau.'], full: 'That is too much!', mix: 'Stir until there are no lumps.',
      flame: 'Turn up the flame.', heating: 'Wait for the oil to get hot.', tooHot: 'Too hot! Lower the flame.', ready: 'Hold still on the oil to pour.', steady: 'Keep your hand still.', big: 'Big enough, let go!',
      splash: 'Tap to splash oil over the middle.', wait: 'Nicely puffed. Wait for the colour.', golden: 'Dark golden. Lift it out!', dark: 'It is burning!',
    },
    verdicts: {
      thin: ['Thin batter', 'Are you making penyaram or a drink?'], thick: ['Heavy batter', 'This could hold up the house.'], sticky: ['Too sweet', 'It is stuck to the wok and to my teeth.'],
      flat: ['Flat', 'Oh dear, it looks like a plate.'], cold: ['Cold oil', 'You soaked it. That is not frying.'], hot: ['Oil too hot', 'Outside done, inside still thinking.'],
      lopsided: ['Out of shape', 'What is that!?'], size: ['Odd size', 'One is not enough and one is too much.'], pale: ['Too pale', 'It is still shy. Longer in the oil.'],
      burnt: ['Burnt', 'Hahaha, so black.'], good: ['Good penyaram', 'Not bad. Save one for your uncle.'], perfect: ['Puffed just right', PRAISE.en],
    },
  },
}

// Nenek (hints and comments) speaks Brunei Malay as at home. Buttons, titles and settings use standard Malay as in Brunei, and
// common English app words stay in English. Ambuyat's 'runny' comment must match its recording.
const ms: Text = {
  home: { best: 'Terbaik', notYet: 'Belum dimasak', soon: 'Akan datang' },
  dishes: { ambuyat: 'Ambuyat', wajid: 'Wajid Temburong', panggang: 'Pulut panggang', penyaram: 'Penyaram' },
  scold: {
    palui: 'Palui! Ambuyat kah ani, atau gam?',
    bida: 'Bida banar! Kucing pun inda mau makan.',
    lului: 'Lului eh! Arang pun lagi sedap.',
    babal: 'Babal! Sudah ku bagi tau, kacau!',
    palis: 'Palis-palis! Jangan bagi tetamu makan ani.',
  },
  board: { ambuyat: 'Ambuyat', wajid: 'Wajid', panggang: 'Panggang', penyaram: 'Penyaram' },
  nameFaults: { length: 'Gunakan 2 hingga 14 huruf.', letters: 'Gunakan huruf dan nombor sahaja.', rude: 'Nenek inda suka nama atu.', taken: 'Nama ini sudah digunakan.' },
  badges: {
    first: ['Masakan pertama', 'Siapkan masakan pertama awda.'], table: ['Meja penuh', 'Masak semua makanan.'], stars: ['Lima bintang', '5 bintang untuk semua makanan.'], fast: ['Tangan laju', 'Ambuyat dalam 55 saat, 4 bintang.'],
    points: ['Hampir sempurna', 'Skor 950 untuk mana-mana makanan.'], orders: ['Cucu kesayangan', 'Siapkan 7 order nenek.'], cat: ['Halau oyen', 'Halau oyen dari meja.'], scolded: ['Palui!', 'Dapat 1 bintang. Tahniah jua.'], allScolds: ['Telinga tebal', 'Sudah dengar semua marah nenek.'],
  },
  ui: {
    badges: 'Badge', won: 'Dapat', notWon: 'Belum', secret: 'Badge rahsia', secretNote: 'Nenek tahu, tapi nenek diam.', newBadge: 'Badge baru: {n}', share: 'Share', savePicture: 'Simpan gambar', noShare: 'Tidak dapat share. Cuba simpan gambar.', dare: 'Lawan skor aku!', dareBad: 'Kau boleh buat lagi bagus?', shareText: 'Aku dapat {n} masak {dish} di Dapur Nenek. Boleh lawan?',
    board: 'Leaderboard', overall: 'Semua', week: 'Minggu ini', ever: 'Sepanjang masa', emptyBoard: 'Belum ada skor. Jadi yang pertama!', noBoard: 'Tiada internet. Cuba lagi sebentar.', nickname: 'Nama panggilan', joinNote: 'Pilih nama untuk sertai. Semua orang boleh lihat.', join: 'Sertai', save: 'Simpan', rename: 'Tukar', remove: 'Padam', leaveAsk: 'Keluar dari leaderboard?', leaveWarn: 'Nama dan skor online awda akan dipadam. Bintang awda masih ada.', placed: 'No. {n} minggu ini',
    pause: 'Pause', paused: 'Rehat sekejap', resume: 'Sambung memasak', settings: 'Settings', done: 'Siap', music: 'Muzik', river: 'Bunyi sungai', cooking: 'Bunyi memasak', voice: 'Suara nenek', wait: 'Loading. Tunggu sebentar.',
    play: 'Mula memasak', back: 'Kembali', menu: 'Menu', restart: 'Mula semula', sound: 'Bunyi', language: 'Bahasa', on: 'on', off: 'off',
    again: 'Masak lagi', score: 'Skor', time: 'Masa', record: 'Rekod baru!',
    orderScore: 'Nenek mau {dish}. {n} skor!', orderTime: 'Nenek mau {dish}. 4 bintang dalam {n}!', orderDone: 'Order siap!', orderPlate: 'Order siap! Pinggan baru: {n}.', orderMissed: 'Belum lagi! {n}', morePlates: 'Order siap! Lagi {n} untuk pinggan baru.', plates: 'Pinggan', platesNote: 'Siapkan order nenek untuk dapat pinggan baru.', plateLeft: 'Lagi {n}', plateOn: 'Dipakai', plateNames: ['Tepi biru', 'Bunga', 'Kaca oren', 'Berbintik', 'Ayam'],
    newGame: 'Padam simpanan', newGameAsk: 'Padam simpanan awda?', newGameWarn: 'Semua bintang, skor, pinggan dan badge akan dipadam dan tidak boleh dikembalikan.', cancel: 'Batal', erase: 'Padam', update: 'Ada versi baru. Refresh', retry: 'Cuba lagi', fullOn: 'Full screen', fullOff: 'Tutup full screen', addHome: 'Add to Home Screen', notes: 'Patch notes', shoo: 'Halau kucing', catHere: 'Eh eh, si oyen ani!', catGone: 'Nah, lari tia ia!', catStole: 'Adedeh, dimakannya tia!',
    loading: 'Loading',
    noWebgl: 'Browser ini tidak dapat membuka 3D. Gunakan Chrome atau Safari yang terbaru.',
    noDish: 'Tiada internet. Cuba lagi sebentar.',
    stars: '{n} daripada 5 bintang', levels: ['Tutup', 'Sikit', 'Sederhana', 'Kuat'],
  },
  ambuyat: {
    heat: 'Panas', water: 'Air', pour: 'Tuang air panas', potDone: 'Ambuyat siap', addChilli: 'Tambah cili', pound: 'Tumbuk', spice: 'Pedas', mixed: 'Sebati', lime: 'Limau', wound: 'Gulungan', lift: 'Angkat', coated: 'Cacah',
    steps: ['Buat cacah', 'Kacau', 'Gulung', 'Cacah'],
    stages: ['Mangkuk cacah. Tambah cili, tekan untuk menumbuk, pusingkan jari untuk menggaul dan tekan lama untuk perah limau, atau gunakan Enter dan anak panah.', 'Mangkuk ambulung. Pusingkan jari untuk mengacau, atau tekan anak panah kiri atau kanan.', 'Candas dalam ambuyat. Pusingkan jari untuk menggulung, atau tekan anak panah kiri atau kanan.', 'Mangkuk cacah. Tekan lama untuk mencacah dan lepaskan untuk mengangkat, atau gunakan Enter.'],
    cheers: { perfect: 'Menjadi!', good: 'Bagus!' },
    hints: {
      chilli: 'Buat cacah dulu. Masukkan cili.', chilliMore: 'Tambah lagi sikit.', chilliEnough: 'Bah cukup, tumbuk tia.', chilliMuch: 'Banyak banar cili tu!',
      pound: 'Tumbuk sampai hancur.', mix: 'Tempoyak sudah. Gaul sampai sebati.', lime: 'Tekan lama untuk perah limau.', limeMuch: 'Masam tu karang!',
      wind: 'Pusingkan candas, gulung tia.', windMore: 'Lagi sikit.', windGood: 'Bah cukup, angkat tia.', windMuch: 'Basar banar tu!', windFast: 'Palan-palan, karang tumpah!',
      dip: 'Tekan lama, cacah tia.', dipGood: 'Angkat tia!', dipMuch: 'Banyak banar tu!',
      start: 'Tuang air panas, kemudian kacau.',
      stir: 'Kacau tarus, karang berketul.',
      pour: 'Alum cukup panas. Tuang lagi.',
      cold: 'Sajuk tia, tuang air panas.',
      enough: 'Bah cukup, udah tia.',
      fast: 'Palan-palan, karang tumpah!',
      keep: 'Kacau lagi sampai jernih.',
      ready: 'Sudah jernih dan pekat. Siap tia!',
    },
    verdicts: {
      raw: ['Belum masak', 'Ani masih air ambulung. Air mesti panas.'],
      runny: ['Terlalu cair', 'Ini untuk dimakan, atau diminum?'],
      stiff: ['Terlalu keras', 'Ani boleh tampal atap. Tambah air.'],
      lumpy: ['Berketul', 'Dah nyangku, kacau lagi tu!', 'Nah, berketul tia. Kurang kacau tu!', 'Adui malai, berketul-ketul tia!', 'Banyak banar ketulnya! Malas mengacau kah?',
        'Bah, ambuyat kah ani, bubur?', 'Ambuyat kah cucur ani?'],
      messy: ['Banyak yang tumpah', 'Nyaman, tapi meja yang makan dulu.'],
      good: ['Boleh tahan', 'Boleh tahan. Lain kali, nenek duduk saja.'],
      perfect: ['Memang menjadi!', PRAISE.ms],
      bland: ['Cacah tawar', 'Mana padasnya ni?'],
      spicy: ['Terlalu pedas', 'Adui malai, padas banar!'],
      sour: ['Terlalu masam', 'Masam banar cacah ah!'],
      small: ['Gulungan damit', 'Damit banar gulungnya tu.'],
      drip: ['Menitik', 'Nah, jatuh tia.'],
      dry: ['Kurang cacah', 'Cacah lagi sikit, tawar tu karang.'],
      soggy: ['Banyak banar cacah', 'Makan kah minum kau ani?'],
    },
  },
  wajid: {
    question: 'Beras yang mana?', pulut: 'Beras pulut: butir besar', jawa: 'Beras Jawa: butir halus',
    steps: ['Karamel', 'Gaul', 'Bungkus'],
    stages: ['Kuali santan dan gula. Pusingkan jari, atau tekan anak panah kiri atau kanan.', 'Kuali beras. Pusingkan jari, atau tekan anak panah kiri atau kanan.', 'Daun nyirik. Tekan lama untuk menambah pulut dan leret untuk melipat, atau gunakan Enter.'],
    heat: 'Panas', colour: 'Warna', flame: 'Api', addRice: 'Masukkan pulut', coated: 'Sebati', wrap: 'Mula bungkus', rice: 'Pulut',
    hints: {
      flame: 'Buka api, kemudian kacau.', tooHot: 'Panas banar tu! Damitkan api.', tooCool: 'Basarkan api sikit.',
      dark: 'Makin hitam. Masukkan pulut!', brown: 'Warna sudah cantik. Masukkan pulut.', stir: 'Kacau tarus, karang hangus.', cook: 'Kacau sampai coklat.',
      fold: 'Gaul sampai ia sebati.', stiff: 'Nah karas tia. Gaul lagi!', coated: 'Sudah sebati. Boleh bungkus.',
      rice: 'Wajid {n}/3: tekan lama untuk isi.', riceFull: 'Banyak banar tu!', foldLeaf: 'Ikut titik untuk melipat.', pin: 'Semat dengan lidi.',
    },
    verdicts: {
      burnt: ['Karamel hangus', 'Dari jeti pun nenek dapat bau.'], pale: ['Terlalu pucat', 'Pucat jua wajid ah, batah sikit masak.'],
      patchy: ['Belum sebati', 'Separuh wajid, separuh nasi. Moden banar.'], burst: ['Terlalu penuh', 'Adui malai, nda lagi muat bah.'],
      loose: ['Bungkusan longgar', 'Angkat palan-palan.'], good: ['Nyaman!', 'Simpan sikit sebelum pakcik datang.'],
      perfect: ['Macam dari Temburong!', PRAISE.ms],
    },
  },
  panggang: {
    question: 'Inti yang mana?', udang: 'Udang kering', daging: 'Daging',
    steps: ['Layur', 'Gulung', 'Panggang'],
    stages: ['Daun pisang di atas api. Gerakkan ke kiri dan kanan, atau gunakan anak panah.', 'Pulut di atas daun pisang. Tekan lama untuk menambah inti dan leret ke atas untuk menggulung, atau gunakan Enter.', 'Lima gulung di atas bara. Kiri dan kanan untuk memilih, Enter untuk membalikkan, bawah untuk mengangkat, atas untuk mengipas.'],
    soft: 'Lembut', scorch: 'Hangus', leafDone: 'Daun sudah siap', filling: 'Inti', coals: 'Bara', char: 'Garing', fan: 'Kipas bara', serveAll: 'Angkat semua',
    hints: {
      leaf: 'Layur seluruh daun di atas api.', leafHot: 'Awas, daun hangus!', leafReady: 'Daun sudah lembut dan berkilat.',
      fill: 'Tekan lama untuk menambah inti.', fillFull: 'Banyak banar tu!', roll: 'Leret ke atas untuk menggulung.', pin: 'Tekan dua-dua hujung.',
      grill: 'Tunggu sampai garing.', turn: 'Tekan untuk membalikkan.', serve: 'Tarik yang siap ke pinggan.', burning: 'Ada yang hangus! Angkat.', fan: 'Bara makin padam. Kipas!',
    },
    verdicts: {
      torn: ['Daun koyak', 'Jangan terburu-buru. Daun pun tahu.'], scorched: ['Daun hangus', 'Adedeh, hangus tia daun ah!'],
      leaky: ['Inti keluar', 'Intinya sudah di luar. Menarik.'], loose: ['Gulungan longgar', 'Ia terbuka sendiri mau bagi salam.'],
      burnt: ['Hangus', 'Arangnya cantik. Mana pulut panggangnya?'], raw: ['Kurang garing', 'Pulut sudah siap. Kan dipanggang lagi.'],
      good: ['Nyaman!', 'Boleh tahan. Jiran sudah tunggu di pintu.'], perfect: ['Garing dan sedap!', PRAISE.ms],
    },
  },
  penyaram: {
    riceFlour: 'Tepung beras', wheatFlour: 'Tepung gandum', syrup: 'Gula anau', smooth: 'Sebati', heat: 'Panas minyak', flame: 'Api', size: 'Basar', colour: 'Warna', puff: 'Kembang', lift: 'Angkat',
    steps: ['Bancuh', 'Tuang', 'Goreng'],
    stages: ['Mangkuk adunan. Tekan lama untuk menuang setiap bahan sampai garisan, kemudian pusingkan jari untuk menggaul, atau gunakan Enter dan anak panah.', 'Kuali minyak. Buka api, kemudian tekan lama tanpa bergerak untuk menuang adunan, atau gunakan Enter.', 'Penyaram di dalam minyak. Tekan untuk menyiram minyak panas di tengah, atau gunakan Enter.'],
    hints: {
      pour: ['Tekan lama, isi tepung beras sampai garisan.', 'Ani tepung gandum pulang.', 'Sudah tu, gula anau.'], full: 'Banyak banar tu!', mix: 'Gaul sampai inda berketul.',
      flame: 'Buka api dulu.', heating: 'Tunggu minyak panas.', tooHot: 'Panas banar tu! Damitkan api.', ready: 'Bah, tuang tia. Jangan gerak.', steady: 'Palan-palan, jangan gerak.', big: 'Bah cukup, udah tia!',
      splash: 'Siram minyak di tengahnya.', wait: 'Sudah kembang. Tunggu warnanya.', golden: 'Sudah garing, angkat tia!', dark: 'Hangus tu karang!',
    },
    verdicts: {
      thin: ['Adunan cair', 'Ani mau buat penyaram kah, mau diminum?'], thick: ['Adunan pekat', 'Karas banar ni, buli tampal atap.'], sticky: ['Terlalu manis', 'Lakat di kuali, lakat di gigi.'],
      flat: ['Inda kembang', 'Adui malai, macam pinggan.'], cold: ['Minyak sajuk', 'Ani rendam, inda goreng.'], hot: ['Minyak terlalu panas', 'Luar sudah, dalam alum.'],
      lopsided: ['Inda bulat', 'Apakan tu!?'], size: ['Saiz ganjil', 'Damit banar kah, basar banar kah ani?'], pale: ['Pucat', 'Pucat jua ah, batah sikit goreng.'],
      burnt: ['Hangus', 'Hahaha, hitam jua.'], good: ['Nyaman!', 'Boleh tahan. Simpan satu untuk pakcik.'], perfect: ['Kembang cantik!', PRAISE.ms],
    },
  },
}

const all = { en, ms }
export const store = {
  get(key: string) { try { return localStorage.getItem(key) } catch { return null } },
  remove(key: string) { try { localStorage.removeItem(key) } catch { /* private mode: nothing was saved */ } },
  set(key: string, value: string) { try { localStorage.setItem(key, value) } catch { /* private mode: play on without saving */ } },
}

const saved = store.get('dapur.lang')
export let lang: Lang = saved === 'en' || saved === 'ms' ? saved : navigator.language.startsWith('ms') ? 'ms' : 'en'
export const t = () => all[lang]
export function setLang(next: Lang) { lang = next; store.set('dapur.lang', next) }
