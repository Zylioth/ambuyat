import type { BadgeId } from './rules.ts'
import type { Hint, Verdict } from './dishes/ambuyat/sim.ts'

export type Lang = 'en' | 'ms'
/** Each one is also the name of a recording in assets/voice. */
export type Scold = 'palui' | 'bida' | 'lului' | 'babal' | 'palis'
export type DishId = 'ambuyat' | 'wajid' | 'panggang'

type Text = {
  home: { best: string; notYet: string; soon: string }
  dishes: Record<DishId, string>
  /** What nenek shouts at a 1-star dish. */
  scold: Record<Scold, string>
  board: Record<DishId, string>
  nameFaults: Record<'length' | 'letters' | 'rude' | 'taken', string>
  badges: Record<BadgeId, [name: string, how: string]>
  ui: Record<'badges' | 'won' | 'notWon' | 'secret' | 'secretNote' | 'newBadge' | 'share' | 'savePicture' | 'noShare' | 'dare' | 'dareBad' | 'shareText' | 'board' | 'overall' | 'week' | 'ever' | 'emptyBoard' | 'noBoard' | 'nickname' | 'joinNote' | 'join' | 'save' | 'rename' | 'remove' | 'leaveAsk' | 'leaveWarn' | 'placed' | 'pause' | 'paused' | 'resume' | 'settings' | 'done' | 'music' | 'river' | 'cooking' | 'voice' | 'wait' | 'play' | 'back' | 'menu' | 'restart' | 'install' | 'sound' | 'language' | 'on' | 'off' | 'again' | 'update' | 'ios' | 'score' | 'time' | 'record' | 'orderScore' | 'orderTime' | 'orderDone' | 'orderPlate' | 'orderMissed' | 'morePlates' | 'plates' | 'platesNote' | 'plateLeft' | 'plateOn' | 'newGame' | 'newGameAsk' | 'newGameWarn' | 'cancel' | 'erase' | 'loading' | 'noWebgl' | 'noDish' | 'stars', string> & { levels: string[]; plateNames: string[] }
  ambuyat: {
    heat: string; water: string; pour: string; lift: string; texture: string; smooth: string; stage: string
    hints: Record<Hint, string>
    /** With more than one line, nenek says a different one each time. */
    verdicts: Record<Verdict, [title: string, nenek: string, ...more: string[]]>
  }
  wajid: Recipe & Record<'pulut' | 'jawa' | 'heat' | 'colour' | 'flame' | 'addRice' | 'coated' | 'wrap' | 'rice', string> & {
    hints: Record<'flame' | 'tooHot' | 'tooCool' | 'dark' | 'brown' | 'stir' | 'cook' | 'fold' | 'stiff' | 'coated' | 'rice' | 'riceFull' | 'foldLeaf' | 'pin', string>
    verdicts: Record<'burnt' | 'pale' | 'patchy' | 'burst' | 'loose' | 'good' | 'perfect', [string, string]>
  }
  panggang: Recipe & Record<'udang' | 'daging' | 'soft' | 'scorch' | 'leafDone' | 'filling' | 'coals' | 'char' | 'fan' | 'serveAll', string> & {
    hints: Record<'leaf' | 'leafHot' | 'leafReady' | 'fill' | 'fillFull' | 'roll' | 'pin' | 'grill' | 'turn' | 'serve' | 'burning' | 'fan', string>
    verdicts: Record<'torn' | 'scorched' | 'leaky' | 'loose' | 'burnt' | 'raw' | 'good' | 'perfect', [string, string]>
  }
}
type Recipe = { question: string; steps: [string, string, string]; stages: [string, string, string] }

/** What nenek says for five stars, whatever the dish. The Malay must match perfect.mp3. */
const PRAISE = { en: 'There, I told you! Now that is delicious!', ms: 'Nah nyangku nyaman hantap bah!' }

const en: Text = {
  home: { best: 'Best', notYet: 'Not cooked yet', soon: 'Coming soon' },
  dishes: { ambuyat: 'Ambuyat', wajid: 'Wajid Temburong', panggang: 'Pulut panggang' },
  scold: {
    palui: 'Palui! Is this ambuyat or glue?',
    bida: 'Bida banar! Even the cat will not eat it.',
    lului: 'Lului eh! Charcoal tastes better.',
    babal: 'Babal! I told you to stir!',
    palis: 'Palis-palis! Do not feed this to guests.',
  },
  board: { ambuyat: 'Ambuyat', wajid: 'Wajid', panggang: 'Panggang' },
  nameFaults: { length: 'Use 2 to 14 letters.', letters: 'Use letters and numbers only.', rude: 'Nenek does not like that name.', taken: 'That name is taken.' },
  badges: {
    first: ['First bowl', 'Finish your first dish.'], table: ['Full table', 'Cook all three dishes.'], stars: ['Five-star cook', 'Get 5 stars on every dish.'], fast: ['Fast hands', 'Ambuyat in 20 seconds, with 4 stars.'],
    points: ['Almost perfect', 'Score 950 on any dish.'], orders: ["Nenek's favourite", 'Finish 7 orders.'], scolded: ['Palui!', 'Get 1 star. Well done, I suppose.'], allScolds: ['Thick skin', 'Heard every scolding nenek has.'],
  },
  ui: {
    badges: 'Badges', won: 'Won', notWon: 'Not yet', secret: 'Secret badge', secretNote: 'Nenek knows. Nenek will not say.', newBadge: 'New badge: {n}', share: 'Share', savePicture: 'Save picture', noShare: 'Could not share. Try saving the picture.', dare: 'Beat my score!', dareBad: 'Can you do better?', shareText: 'I scored {n} for {dish} in Dapur Nenek. Can you beat me?',
    board: 'Leaderboard', overall: 'Overall', week: 'This week', ever: 'All time', emptyBoard: 'No scores yet. Be the first!', noBoard: 'Could not connect. Try again later.', nickname: 'Nickname', joinNote: 'Pick a nickname to join. Everyone can see it.', join: 'Join', save: 'Save', rename: 'Rename', remove: 'Remove', leaveAsk: 'Leave the leaderboard?', leaveWarn: 'This deletes your nickname and online scores. Your stars stay.', placed: 'No. {n} this week',
    pause: 'Pause', paused: 'Paused', resume: 'Keep cooking', settings: 'Settings', done: 'Done', music: 'Music', river: 'River', cooking: 'Cooking sounds', voice: "Nenek's voice", wait: 'Loading. One moment.',
    play: 'Start cooking', back: 'Back', menu: 'Menu', restart: 'Start over', install: 'Install', sound: 'Sound', language: 'Language', on: 'on', off: 'off',
    again: 'Make another', score: 'Score', time: 'Time', record: 'New record!',
    orderScore: 'I want {dish}. Score {n}!', orderTime: 'I want {dish}. 4 stars within {n}!', orderDone: 'Order done!', orderPlate: 'Order done! New plate: {n}.', orderMissed: 'Not yet! {n}', morePlates: 'Order done! {n} more for a new plate.', plates: 'Plates', platesNote: "Finish nenek's orders to win more.", plateLeft: '{n} to go', plateOn: 'In use', plateNames: ['Blue rim', 'Flowers', 'Orange glass', 'Speckled', 'Rooster'],
    newGame: 'New game', newGameAsk: 'Start a new game?', newGameWarn: 'This deletes all your stars, scores, plates and badges. You cannot undo it.', cancel: 'Cancel', erase: 'Delete', update: 'New version. Refresh',
    ios: 'To install on iPhone: tap Share, then Add to Home Screen.',
    loading: 'Loading',
    noWebgl: 'This browser could not start 3D. Try the latest Chrome or Safari.',
    noDish: 'Could not load this dish. Check your internet and try again.',
    stars: '{n} out of 5 stars', levels: ['Off', 'Low', 'Medium', 'High'],
  },
  ambuyat: {
    heat: 'Heat', water: 'Water', pour: 'Pour hot water', lift: 'Lift the spoon', texture: 'Texture', smooth: 'Smoothness',
    stage: 'Bowl of ambulung. Drag in circles to stir, or hold the left or right arrow key.',
    hints: {
      start: 'Slide to pour, then stir in circles.',
      stir: 'Keep stirring, or it goes lumpy.',
      pour: 'Not hot enough yet. Pour more.',
      cold: 'It has cooled down. Add hot water.',
      enough: "That's enough water. Stop pouring.",
      fast: 'Slow down, you are splashing it!',
      keep: 'Keep stirring until it turns clear.',
      ready: 'Clear and stretchy. Lift the spoon!',
    },
    verdicts: {
      raw: ['Still raw', 'This is starch water. Hotter, and faster.'],
      runny: ['Too runny', 'Are we eating it or drinking it?'],
      stiff: ['Too stiff', 'I could patch the roof with this. More water.'],
      lumpy: ['Lumpy', 'I found a lump. And its whole family.'],
      messy: ['Half on the table', 'Good ambuyat. Shame the table is eating it.'],
      good: ['Good bowl', 'Not bad. Next time, I sit and you cook.'],
      perfect: ['Just right', PRAISE.en],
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
      torn: ['Torn leaf', 'You were in a hurry with the leaf. It noticed.'], scorched: ['Scorched leaf', 'Soften the leaf, not cremate it.'],
      leaky: ['Filling everywhere', 'The filling is outside. Interesting.'], loose: ['Loose roll', 'It is unrolling to say hello.'],
      burnt: ['Burnt', 'Good charcoal. Where is the pulut panggang?'], raw: ['Needs more fire', 'Pulut, yes. Panggang, not yet.'],
      good: ['Good panggang', 'Not bad. The neighbours are already at the door.'], perfect: ['Grilled just right', PRAISE.en],
    },
  },
}

// Nenek (hints and comments) speaks Brunei Malay as at home. Buttons, titles and settings use standard Malay as in Brunei, and
// common English app words stay in English. Ambuyat's 'runny' comment must match its recording.
const ms: Text = {
  home: { best: 'Terbaik', notYet: 'Belum dimasak', soon: 'Akan datang' },
  dishes: { ambuyat: 'Ambuyat', wajid: 'Wajid Temburong', panggang: 'Pulut panggang' },
  scold: {
    palui: 'Palui! Ambuyat kah ani, atau gam?',
    bida: 'Bida banar! Kucing pun inda mau makan.',
    lului: 'Lului eh! Arang pun lagi sedap.',
    babal: 'Babal! Sudah ku bagi tau, kacau!',
    palis: 'Palis-palis! Jangan bagi tetamu makan ani.',
  },
  board: { ambuyat: 'Ambuyat', wajid: 'Wajid', panggang: 'Panggang' },
  nameFaults: { length: 'Gunakan 2 hingga 14 huruf.', letters: 'Gunakan huruf dan nombor sahaja.', rude: 'Nenek inda suka nama atu.', taken: 'Nama ini sudah digunakan.' },
  badges: {
    first: ['Masakan pertama', 'Siapkan masakan pertama awda.'], table: ['Meja penuh', 'Masak ketiga-tiga makanan.'], stars: ['Lima bintang', '5 bintang untuk semua makanan.'], fast: ['Tangan laju', 'Ambuyat dalam 20 saat, 4 bintang.'],
    points: ['Hampir sempurna', 'Skor 950 untuk mana-mana makanan.'], orders: ['Cucu kesayangan', 'Siapkan 7 order nenek.'], scolded: ['Palui!', 'Dapat 1 bintang. Tahniah jua.'], allScolds: ['Telinga tebal', 'Sudah dengar semua marah nenek.'],
  },
  ui: {
    badges: 'Badge', won: 'Dapat', notWon: 'Belum', secret: 'Badge rahsia', secretNote: 'Nenek tahu, tapi nenek diam.', newBadge: 'Badge baru: {n}', share: 'Share', savePicture: 'Simpan gambar', noShare: 'Tidak dapat share. Cuba simpan gambar.', dare: 'Lawan skor aku!', dareBad: 'Kau boleh buat lagi bagus?', shareText: 'Aku dapat {n} masak {dish} di Dapur Nenek. Boleh lawan?',
    board: 'Leaderboard', overall: 'Semua', week: 'Minggu ini', ever: 'Sepanjang masa', emptyBoard: 'Belum ada skor. Jadi yang pertama!', noBoard: 'Tiada internet. Cuba lagi sebentar.', nickname: 'Nama panggilan', joinNote: 'Pilih nama untuk sertai. Semua orang boleh lihat.', join: 'Sertai', save: 'Simpan', rename: 'Tukar', remove: 'Padam', leaveAsk: 'Keluar dari leaderboard?', leaveWarn: 'Nama dan skor online awda akan dipadam. Bintang awda masih ada.', placed: 'No. {n} minggu ini',
    pause: 'Pause', paused: 'Rehat sekejap', resume: 'Sambung memasak', settings: 'Settings', done: 'Siap', music: 'Muzik', river: 'Bunyi sungai', cooking: 'Bunyi memasak', voice: 'Suara nenek', wait: 'Loading. Tunggu sebentar.',
    play: 'Mula memasak', back: 'Kembali', menu: 'Menu', restart: 'Mula semula', install: 'Install', sound: 'Bunyi', language: 'Bahasa', on: 'on', off: 'off',
    again: 'Masak lagi', score: 'Skor', time: 'Masa', record: 'Rekod baru!',
    orderScore: 'Nenek mau {dish}. {n} skor!', orderTime: 'Nenek mau {dish}. 4 bintang dalam {n}!', orderDone: 'Order siap!', orderPlate: 'Order siap! Pinggan baru: {n}.', orderMissed: 'Belum lagi! {n}', morePlates: 'Order siap! Lagi {n} untuk pinggan baru.', plates: 'Pinggan', platesNote: 'Siapkan order nenek untuk dapat pinggan baru.', plateLeft: 'Lagi {n}', plateOn: 'Dipakai', plateNames: ['Tepi biru', 'Bunga', 'Kaca oren', 'Berbintik', 'Ayam'],
    newGame: 'Game baru', newGameAsk: 'Mula game baru?', newGameWarn: 'Semua bintang, skor, pinggan dan badge akan dipadam dan tidak boleh dikembalikan.', cancel: 'Batal', erase: 'Padam', update: 'Ada versi baru. Refresh',
    ios: 'Untuk install di iPhone: tekan Share, kemudian Add to Home Screen.',
    loading: 'Loading',
    noWebgl: 'Browser ini tidak dapat membuka 3D. Gunakan Chrome atau Safari yang terbaru.',
    noDish: 'Tiada internet. Cuba lagi sebentar.',
    stars: '{n} daripada 5 bintang', levels: ['Tutup', 'Sikit', 'Sederhana', 'Kuat'],
  },
  ambuyat: {
    heat: 'Panas', water: 'Air', pour: 'Tuang air panas', lift: 'Angkat sudu', texture: 'Pekat', smooth: 'Licin',
    stage: 'Mangkuk ambulung. Pusingkan jari untuk mengacau, atau tekan anak panah kiri atau kanan.',
    hints: {
      start: 'Tuang air panas, kemudian kacau.',
      stir: 'Kacau tarus, karang berketul.',
      pour: 'Alum cukup panas. Tuang lagi.',
      cold: 'Sajuk tia, tuang air panas.',
      enough: 'Bah cukup, udah tia.',
      fast: 'Palan-palan, karang tumpah!',
      keep: 'Kacau lagi sampai jernih.',
      ready: 'Sudah jernih dan pekat. Angkat sudu!',
    },
    verdicts: {
      raw: ['Belum masak', 'Ani masih air ambulung. Air mesti panas.'],
      runny: ['Terlalu cair', 'Ini untuk dimakan, atau diminum?'],
      stiff: ['Terlalu keras', 'Ani boleh tampal atap. Tambah air.'],
      lumpy: ['Berketul', 'Nah, berketul tia. Kurang kacau tu!', 'Adui malai, berketul-ketul tia!', 'Banyak banar ketulnya! Malas mengacau kah?',
        'Bah, ambuyat kah ani, bubur?', 'Ambuyat kah cucur ani?'],
      messy: ['Banyak yang tumpah', 'Nyaman, tapi meja yang makan dulu.'],
      good: ['Boleh tahan', 'Boleh tahan. Lain kali, nenek duduk saja.'],
      perfect: ['Memang menjadi!', PRAISE.ms],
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
      torn: ['Daun koyak', 'Jangan terburu-buru. Daun pun tahu.'], scorched: ['Daun hangus', 'Suruh layur, bukan bakar.'],
      leaky: ['Inti keluar', 'Intinya sudah di luar. Menarik.'], loose: ['Gulungan longgar', 'Ia terbuka sendiri mau bagi salam.'],
      burnt: ['Hangus', 'Arangnya cantik. Mana pulut panggangnya?'], raw: ['Kurang garing', 'Pulut sudah siap. Kan dipanggang lagi.'],
      good: ['Nyaman!', 'Boleh tahan. Jiran sudah tunggu di pintu.'], perfect: ['Garing dan sedap!', PRAISE.ms],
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
