// ---------- Harakat (vowel marks) ----------
const HARAKAT = [
  {mark:'بَ', name:'Fatha', arName:'فَتْحَة', snd:'a', desc:'A small line <b>above</b> the letter → "a".', ex:'بَ = ba'},
  {mark:'بِ', name:'Kasra', arName:'كَسْرَة', snd:'i', desc:'A small line <b>below</b> the letter → "i".', ex:'بِ = bi'},
  {mark:'بُ', name:'Damma', arName:'ضَمَّة', snd:'u', desc:'A tiny و <b>above</b> the letter → "u".', ex:'بُ = bu'},
  {mark:'أَبْ', name:'Sukun', arName:'سُكُون', snd:'no vowel', desc:'A small <b>circle</b> → no vowel, just stop on the letter.', ex:'أَبْ = ab'},
  {mark:'رَبّ', name:'Shadda', arName:'شَدَّة', snd:'double', desc:'A little <b>"w"</b> → say the letter <b>twice</b> (hold it).', ex:'رَبّ = rabb'},
  {mark:'بَا', name:'Long aa', arName:'أَلِف مَدّ', snd:'aa', desc:'Fatha + ا → a <b>long</b> "aa".', ex:'بَا = baa'},
  {mark:'بِي', name:'Long ii', arName:'يَاء مَدّ', snd:'ii', desc:'Kasra + ي → a <b>long</b> "ii".', ex:'بِي = bii'},
  {mark:'بُو', name:'Long uu', arName:'وَاو مَدّ', snd:'uu', desc:'Damma + و → a <b>long</b> "uu".', ex:'بُو = buu'},
  {mark:'كِتَابٌ', name:'Tanween', arName:'تَنْوِين', snd:'-un / -an / -in', desc:'A <b>doubled</b> vowel adds an "n" at the end of a word: ٌ un · ً an · ٍ in.', ex:'كِتَابٌ = kitaabun'},
  {mark:'آمَنَ', name:'Madda', arName:'مَدَّة', snd:'aa', desc:'A wavy line on alif (آ) → long "aa" at the start.', ex:'آمَنَ = aamana'},
  {mark:'الرَّحْمَٰنِ', name:'Dagger alif', arName:'أَلِف خَنْجَرِيَّة', snd:'aa', desc:'A <b>tiny standing alif</b> (mostly in the Quran) → long "aa".', ex:'الرَّحْمَٰنِ = ar-raHmaani'},
];
// letters for the vowel grid: [letter, latin sound]
const HK_GRID = [['ب','b'],['ت','t'],['د','d'],['س','s'],['م','m'],['ن','n'],['ل','l'],['ك','k'],['ر','r'],['ف','f']];
const HK_VOWELS = [['َ','a'],['ِ','i'],['ُ','u']];
const HK_LONG = [['َا','aa'],['ِي','ii'],['ُو','uu']];

// ---------- Quran track ----------
const AYAH = n => `https://everyayah.com/data/Alafasy_128kbps/${n}.mp3`;
const QURAN = [
  { id:'q1', title:'Daily Islamic Phrases', goal:'The phrases Muslims say every day — and what they mean.',
    tips:[
      'Every phrase here is <b>Fusha</b> — the same Arabic as the Quran.',
      'اللَّه (Allah) appears in almost all of them. Notice the shadda on ل: al-laah.',
      'Read each one with the harakat you learned. Then check with 🔊.',
    ],
    words:[
      {ar:'بِسْمِ اللَّهِ',tr:'bismillaah',en:'In the name of Allah'},
      {ar:'الْحَمْدُ لِلَّهِ',tr:'al-Hamdu lillaah',en:'All praise is for Allah'},
      {ar:'سُبْحَانَ اللَّهِ',tr:'subHaana-llaah',en:'Glory be to Allah'},
      {ar:'اللَّهُ أَكْبَرُ',tr:'allaahu akbar',en:'Allah is the Greatest'},
      {ar:'لَا إِلَٰهَ إِلَّا اللَّهُ',tr:'laa ilaaha illa-llaah',en:'There is no god but Allah'},
      {ar:'إِنْ شَاءَ اللَّهُ',tr:"in shaa'a-llaah",en:'If Allah wills'},
      {ar:'مَا شَاءَ اللَّهُ',tr:"maa shaa'a-llaah",en:'What Allah has willed (praise)'},
      {ar:'أَسْتَغْفِرُ اللَّهَ',tr:'astaghfiru-llaah',en:"I seek Allah's forgiveness"},
      {ar:'جَزَاكَ اللَّهُ خَيْرًا',tr:'jazaaka-llaahu khayran',en:'May Allah reward you with good'},
      {ar:'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',tr:"as-salaamu 'alaykum wa raHmatu-llaah",en:'Peace and the mercy of Allah be upon you'},
    ]},
  { id:'q2', title:'Al-Fatiha, Word by Word', goal:'Understand every word of the surah you pray with.',
    tips:[
      'You recite Al-Fatiha in every prayer — now you will <b>understand</b> it.',
      'لِ (li-) means "for / belongs to": لِلَّهِ = for Allah.',
      'نَـ (na-) at the start of a verb = "we": نَعْبُدُ = we worship, نَسْتَعِينُ = we ask for help.',
    ],
    ayat:[
      {n:'001001',ar:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',en:'In the name of Allah, the Most Gracious, the Most Merciful.'},
      {n:'001002',ar:'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',en:'All praise is for Allah, Lord of the worlds,'},
      {n:'001003',ar:'الرَّحْمَٰنِ الرَّحِيمِ',en:'the Most Gracious, the Most Merciful,'},
      {n:'001004',ar:'مَالِكِ يَوْمِ الدِّينِ',en:'Master of the Day of Judgment.'},
      {n:'001005',ar:'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',en:'You alone we worship, and You alone we ask for help.'},
      {n:'001006',ar:'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',en:'Guide us to the straight path —'},
      {n:'001007',ar:'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',en:'the path of those You have blessed, not of those who earned anger, nor of those who went astray.'},
    ],
    words:[
      {ar:'بِسْمِ',tr:'bismi',en:'In the name of'},
      {ar:'اللَّهِ',tr:'allaahi',en:'Allah'},
      {ar:'الرَّحْمَٰنِ',tr:'ar-raHmaani',en:'The Most Gracious'},
      {ar:'الرَّحِيمِ',tr:'ar-raHiimi',en:'The Most Merciful'},
      {ar:'الْحَمْدُ',tr:'al-Hamdu',en:'All praise'},
      {ar:'لِلَّهِ',tr:'lillaahi',en:'(is) for Allah'},
      {ar:'رَبِّ',tr:'rabbi',en:'Lord (of)'},
      {ar:'الْعَالَمِينَ',tr:"al-'aalamiina",en:'The worlds'},
      {ar:'مَالِكِ',tr:'maaliki',en:'Master / Owner (of)'},
      {ar:'يَوْمِ',tr:'yawmi',en:'The Day (of)'},
      {ar:'الدِّينِ',tr:'ad-diini',en:'Judgment / Recompense'},
      {ar:'إِيَّاكَ',tr:'iyyaaka',en:'You alone'},
      {ar:'نَعْبُدُ',tr:"na'budu",en:'We worship'},
      {ar:'نَسْتَعِينُ',tr:"nasta'iinu",en:'We ask for help'},
      {ar:'اهْدِنَا',tr:'ihdinaa',en:'Guide us'},
      {ar:'الصِّرَاطَ',tr:'aS-Siraata',en:'The path'},
      {ar:'الْمُسْتَقِيمَ',tr:'al-mustaqiima',en:'The straight'},
      {ar:'الَّذِينَ',tr:'alladhiina',en:'Those who'},
      {ar:'أَنْعَمْتَ',tr:"an'amta",en:'You have blessed'},
      {ar:'عَلَيْهِمْ',tr:"'alayhim",en:'Upon them'},
      {ar:'غَيْرِ',tr:'ghayri',en:'Not (of)'},
      {ar:'الْمَغْضُوبِ',tr:'al-maghDuubi',en:'Those who earned anger'},
      {ar:'وَلَا',tr:'wa laa',en:'And not'},
      {ar:'الضَّالِّينَ',tr:'aD-Daalliina',en:'Those who went astray'},
    ]},
  { id:'q3', title:'Top Quran Words', goal:'The words you will meet again and again in the Quran.',
    tips:[
      'These few words appear <b>thousands</b> of times in the Quran.',
      'Small words like فِي (in), عَلَى (on), إِلَى (to) are in almost every ayah.',
      'Arabic words come from 3-letter roots: ع ل م (knowing) → عِلْم knowledge, عَالَمِين worlds, يَعْلَمُونَ they know.',
    ],
    words:[
      {ar:'اللَّهُ',tr:'allaahu',en:'Allah (God)'},
      {ar:'قَالَ',tr:'qaala',en:'He said'},
      {ar:'قُلْ',tr:'qul',en:'Say! (command)'},
      {ar:'كَانَ',tr:'kaana',en:'He was'},
      {ar:'آمَنُوا',tr:'aamanuu',en:'They believed'},
      {ar:'خَلَقَ',tr:'khalaqa',en:'He created'},
      {ar:'الْأَرْضُ',tr:'al-arDu',en:'The earth'},
      {ar:'السَّمَاءُ',tr:"as-samaa'u",en:'The sky / heaven'},
      {ar:'النَّاسُ',tr:'an-naasu',en:'People / mankind'},
      {ar:'الْكِتَابُ',tr:'al-kitaabu',en:'The Book'},
      {ar:'عِلْمٌ',tr:"'ilmun",en:'Knowledge'},
      {ar:'قَلْبٌ',tr:'qalbun',en:'Heart'},
      {ar:'رَسُولٌ',tr:'rasuulun',en:'Messenger'},
      {ar:'الْحَقُّ',tr:'al-Haqqu',en:'The truth'},
      {ar:'رَحْمَةٌ',tr:'raHmatun',en:'Mercy'},
      {ar:'الْجَنَّةُ',tr:'al-jannatu',en:'Paradise'},
      {ar:'النَّارُ',tr:'an-naaru',en:'The Fire (Hell)'},
      {ar:'الصَّلَاةُ',tr:'aS-Salaatu',en:'The prayer'},
      {ar:'إِنَّ',tr:'inna',en:'Indeed / truly'},
      {ar:'فِي',tr:'fii',en:'In'},
      {ar:'عَلَى',tr:"'alaa",en:'On / upon'},
      {ar:'إِلَى',tr:'ilaa',en:'To / towards'},
      {ar:'مَا',tr:'maa',en:'What / not'},
      {ar:'يَا',tr:'yaa',en:'O … (calling someone)'},
    ]},
  { id:'q4', title:'Al-Ikhlas + Final Test', goal:'Understand Surat Al-Ikhlas, then pass the Quran final test.',
    final:true,
    tips:[
      'Al-Ikhlas is short but it is said to equal a third of the Quran in meaning.',
      'لَمْ (lam) + verb = "did not": لَمْ يَلِدْ = He did not beget.',
      'Keep going: open any surah with harakat and read it aloud — you can do it now!',
    ],
    ayat:[
      {n:'112001',ar:'قُلْ هُوَ اللَّهُ أَحَدٌ',en:'Say: He is Allah, the One.'},
      {n:'112002',ar:'اللَّهُ الصَّمَدُ',en:'Allah, the Eternal Refuge.'},
      {n:'112003',ar:'لَمْ يَلِدْ وَلَمْ يُولَدْ',en:'He neither begets nor is born,'},
      {n:'112004',ar:'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',en:'and there is none comparable to Him.'},
    ],
    words:[
      {ar:'أَحَدٌ',tr:'aHadun',en:'One (the only One)'},
      {ar:'الصَّمَدُ',tr:'aS-Samadu',en:'The Eternal Refuge'},
      {ar:'لَمْ',tr:'lam',en:'Did not'},
      {ar:'يَلِدْ',tr:'yalid',en:'Beget (have a child)'},
      {ar:'يُولَدْ',tr:'yuulad',en:'Be born'},
      {ar:'كُفُوًا',tr:'kufuwan',en:'Equal / comparable'},
      {ar:'قُلْ هُوَ اللَّهُ أَحَدٌ',tr:'qul huwa-llaahu aHad',en:'Say: He is Allah, the One'},
      {ar:'لَمْ يَلِدْ وَلَمْ يُولَدْ',tr:'lam yalid wa lam yuulad',en:'He neither begets nor is born'},
    ]},
];

// harakat lesson
const HK_LESSON = { id:'hk', title:'Harakat — Vowel Marks', goal:'Read any Arabic word with its vowels — including the Quran.',
  harakat:true,
  tips:[
    'Harakat are tiny marks above or below letters that tell you the <b>vowel</b>.',
    'Kids\' books and the <b>Quran</b> always have them. Newspapers usually don\'t.',
    'In ال (the): before "sun letters" (ت ث د ذ ر ز س ش ص ض ط ظ ل ن) the ل is silent and the next letter doubles: الشَّمْس = ash-shams. Before others you say it: الْقَمَر = al-qamar.',
  ],
  words:[
    {ar:'بَابٌ',tr:'baabun',en:'A door'},
    {ar:'كَتَبَ',tr:'kataba',en:'He wrote'},
    {ar:'قَلَمٌ',tr:'qalamun',en:'A pen'},
    {ar:'بَيْتٌ',tr:'baytun',en:'A house'},
    {ar:'شَمْسٌ',tr:'shamsun',en:'A sun'},
    {ar:'مِنْ',tr:'min',en:'From'},
    {ar:'هُوَ',tr:'huwa',en:'He'},
    {ar:'هِيَ',tr:'hiya',en:'She'},
    {ar:'رَبٌّ',tr:'rabbun',en:'A lord'},
    {ar:'أُمٌّ',tr:'ummun',en:'A mother'},
    {ar:'جَمِيلٌ',tr:'jamiilun',en:'Beautiful'},
    {ar:'كِتَابٌ',tr:'kitaabun',en:'A book'},
    {ar:'نُورٌ',tr:'nuurun',en:'Light'},
    {ar:'سَلَامٌ',tr:'salaamun',en:'Peace'},
    {ar:'الشَّمْسُ',tr:'ash-shamsu',en:'The sun (sun letter)'},
    {ar:'الْقَمَرُ',tr:'al-qamaru',en:'The moon (moon letter)'},
  ]};

// ---------- lessons + tracks ----------
const LESSONS = {};
['l1','l2','d3','d4','d5','d6','d7'].forEach((id, i) => LESSONS[id] = {...DAYS[i], id, egTip: EG_TIPS[i]});
LESSONS.hk = HK_LESSON;
QURAN.forEach(q => LESSONS[q.id] = q);
const TRACKS = {
  fus:   {name:'Fusha', ar:'فصحى', icon:'⭐', note:'Recommended first: Modern Standard Arabic — understood everywhere, used in news, books and school.',
          path:['l1','l2','hk','d3','d4','d5','d6','d7']},
  quran: {name:'Quran', ar:'قرآن', icon:'📖', note:'Recommended second: read and understand the words of the Quran (Classical Fusha with full harakat).',
          path:['l1','l2','hk','q1','q2','q3','q4']},
  eg:    {name:'Egyptian', ar:'مصري', icon:'🇪🇬', note:'Third: how people actually talk in Egypt — movies, music, daily life.',
          path:['l1','l2','hk','d3','d4','d5','d6','d7']},
};
