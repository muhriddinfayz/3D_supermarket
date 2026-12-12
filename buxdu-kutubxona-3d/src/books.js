// Kutubxona fondi: bo‘limlar va kitoblar.
// Har bir kitobda 2–3 ta o‘qiladigan sahifa bor (title va annotatsiya sahifalari avtomatik qo‘shiladi).
// src turlari:
//   "retell"  — asar mazmunining qisqacha bayoni (ARM tayyorlagan tanishuv matni, asl matn emas);
//   "text"    — asl matn (jamoat mulki bo‘lgan asarlar);
//   "course"  — ARM tayyorlagan o‘quv matni.
// Sahifa matni: "## " bilan boshlangan qator — sarlavha; bo‘sh qator — yangi xatboshi;
// oddiy qator ko‘chishi saqlanadi (she’rlar uchun); ``` ichidagi qatorlar — kod.

export const SECTIONS = [
  { id: "mumtoz", name: { uz: "Mumtoz adabiyot", ru: "Классическая литература", en: "Classical literature" }, color: "#8c2f39" },
  { id: "xx", name: { uz: "XX asr o‘zbek adabiyoti", ru: "Узбекская литература XX века", en: "20th-century Uzbek literature" }, color: "#9a6a2f" },
  { id: "jahon", name: { uz: "Jahon adabiyoti", ru: "Мировая литература", en: "World literature" }, color: "#4b3a78" },
  { id: "tarix", name: { uz: "Tarix", ru: "История", en: "History" }, color: "#7a4a24" },
  { id: "matem", name: { uz: "Matematika", ru: "Математика", en: "Mathematics" }, color: "#1d5a9a" },
  { id: "fizika", name: { uz: "Fizika va astronomiya", ru: "Физика и астрономия", en: "Physics & astronomy" }, color: "#24477a" },
  { id: "it", name: { uz: "Axborot texnologiyalari", ru: "Информационные технологии", en: "Information technology" }, color: "#11727a" },
  { id: "iqtisod", name: { uz: "Iqtisodiyot va turizm", ru: "Экономика и туризм", en: "Economics & tourism" }, color: "#2f6e55" },
  { id: "til", name: { uz: "Tillar va tilshunoslik", ru: "Языки и лингвистика", en: "Languages & linguistics" }, color: "#a33a2a" },
  { id: "pedagog", name: { uz: "Pedagogika va psixologiya", ru: "Педагогика и психология", en: "Education & psychology" }, color: "#5f7a2c" },
  { id: "tabiiy", name: { uz: "Tabiiy fanlar va tibbiyot", ru: "Естественные науки и медицина", en: "Natural sciences & medicine" }, color: "#2f7a46" },
  { id: "sanat", name: { uz: "San’at va madaniyat", ru: "Искусство и культура", en: "Arts & culture" }, color: "#1b7590" },
];

const ARM = "BuxDU ARM";

export const BOOKS = [
  // --- Mumtoz adabiyot ---------------------------------------------------------
  {
    id: "xamsa", sec: "mumtoz", title: "Xamsa", author: "Alisher Navoiy", year: "1483–1485", lang: "uz", copies: 3, color: "#7a2430",
    genre: "Dostonlar turkumi", src: "retell", tags: "navoiy farhod shirin layli majnun doston",
    note: "Navoiyning besh dostondan iborat shoh asari — turkiy tilda yaratilgan birinchi to‘liq «Xamsa». Tanishuv nusxasida turkum tarkibi va dostonlar mazmuni qisqacha bayon qilingan.",
    pages: [
      "## «Xamsa» nima?\n\nSharq adabiyotida besh dostondan iborat turkum «xamsa» (arabcha «beshlik») deb ataladi. Bu an’anani Nizomiy Ganjaviy boshlagan, Xusrav Dehlaviy va Abdurahmon Jomiy davom ettirgan.\n\nAlisher Navoiy (1441–1501) bu turkumni turkiy tilda ilk bor to‘liq yaratdi:\n1. «Hayrat ul-abror» — falsafiy-axloqiy doston;\n2. «Farhod va Shirin»;\n3. «Layli va Majnun»;\n4. «Sab’ai sayyor» («Yetti sayyora»);\n5. «Saddi Iskandariy» («Iskandar devori»).\n\nNavoiy o‘tmishdoshlari mavzularini takrorlamay, ularga yangi mazmun va qahramonlar bag‘ishladi.",
      "## «Farhod va Shirin»\n\nDoston qahramoni Farhod — Chin xoqonining o‘g‘li. U yoshligidanoq ilm va hunarga chanqoq: tosh yo‘nish, me’morlik, naqqoshlik sirlarini puxta egallaydi.\n\nTaqdir uni Arman yurtiga yetaklaydi. U yerda Farhod xalq uchun tog‘ bag‘ridan ariq qazib, suv chiqaradi va go‘zal Shirin bilan uchrashadi. Ikki yosh o‘rtasida pok muhabbat tug‘iladi.\n\nAmmo Eron shohi Xusrav ham Shiringa da’vogar. Kuch bilan yengolmagan raqib hiyla yo‘liga o‘tadi. Navoiy Farhod obrazida mehnatsevar, mard va sadoqatli insonning orzu-ideallarini mujassam etgan.",
      "## «Layli va Majnun» va «Saddi Iskandariy»\n\n«Layli va Majnun»da maktabdosh Qays va Laylining muhabbati hikoya qilinadi. Qays ishq dardida «Majnun» laqabini oladi, biroq uning ko‘ngli dunyodagi eng pok tuyg‘u bilan to‘la.\n\n«Saddi Iskandariy» — turkumning yakunlovchi dostoni. Unda Iskandar adolatli hukmdor va donishmand sifatida tasvirlanadi; shoir hukmdorlik — xalq oldidagi mas’uliyat ekanini ta’kidlaydi.\n\n«Xamsa» besh asrdan beri o‘qilib kelinmoqda: undagi do‘stlik, sadoqat, adolat va ilmga muhabbat g‘oyalari bugun ham dolzarb.",
    ],
  },
  {
    id: "boburnoma", sec: "mumtoz", title: "Boburnoma", author: "Zahiriddin Muhammad Bobur", year: "XVI asr", lang: "uz", copies: 3, color: "#2f4f3a",
    genre: "Memuar", src: "retell", tags: "bobur andijon fargona hindiston memuar",
    note: "Bobur o‘z hayoti va zamonasi haqida yozgan mashhur xotira-solnoma. Tanishuv nusxasida muallif hayoti, asar tuzilishi va Farg‘ona tasviri haqida so‘z boradi.",
    pages: [
      "## Muallif haqida\n\nZahiriddin Muhammad Bobur 1483-yilda Andijonda tug‘ildi. Otasi Umarshayx Mirzo vafotidan so‘ng, 1494-yilda, o‘n ikki yoshida Farg‘ona taxtiga o‘tirdi.\n\nUning hayoti jang va yurishlarda o‘tdi: Samarqandni bir necha bor egalladi va qo‘ldan berdi, keyin Kobulda hukmronlik qildi. 1526-yilda Panipat jangida g‘alaba qozonib, Hindistonda yangi saltanatga asos soldi. Bobur 1530-yilda Agrada vafot etdi.\n\nBobur nafaqat sarkarda, balki iste’dodli shoir va olim ham edi.",
      "## Asar tuzilishi\n\n«Boburnoma» — muallifning o‘z hayoti va zamonasi haqidagi xotira-solnomasi. Voqealar yilma-yil bayon qilinadi va uch katta qismdan iborat: Movarounnahr, Kobul va Hindiston voqealari.\n\nAsar samimiyligi bilan ajralib turadi: Bobur g‘alabalari bilan birga xatolarini ham yashirmaydi, raqiblariga ham adolatli baho beradi.\n\nUnda shaharlar, tog‘lar, daryolar, o‘simlik va hayvonot dunyosi, xalqlarning urf-odatlari aniq tasvirlangan. Shu bois «Boburnoma» tarixchilar, geograflar va tilshunoslar uchun ham bebaho manba.",
      "## Farg‘ona tasviri\n\nAsar Farg‘ona viloyati tasviri bilan boshlanadi. Bobur ona yurtining shaharlari — Andijon, O‘sh, Marg‘ilon, Isfara, Xo‘jand haqida mehr bilan yozadi: bog‘lari, mevalari, ovlari va odamlarini birma-bir sanab o‘tadi.\n\nKeyinchalik Hindistonda yashaganida ham u yurt sog‘inchini, Farg‘onaning qovun-uzumlarini qayta-qayta eslaydi.\n\nAsar ko‘plab tillarga tarjima qilingan va jahon memuar adabiyotining yorqin namunalaridan biri sifatida e’tirof etiladi.",
    ],
  },
  {
    id: "muhokamat", sec: "mumtoz", title: "Muhokamat ul-lug‘atayn", author: "Alisher Navoiy", year: "1499", lang: "uz", copies: 2, color: "#5b3a1e",
    genre: "Ilmiy-filologik risola", src: "retell", tags: "navoiy til turkiy forsiy tilshunoslik",
    note: "«Ikki til muhokamasi» — Navoiyning turkiy va forsiy tillarni qiyoslagan risolasi. Tanishuv nusxasida asarning maqsadi va asosiy dalillari bayon qilingan.",
    pages: [
      "## Ikki til muhokamasi\n\n«Muhokamat ul-lug‘atayn» — «Ikki til muhokamasi». Navoiy bu risolani umrining oxirlarida, 1499-yilda yozgan. Unda turkiy va forsiy tillar qiyoslanadi.\n\nO‘sha davrda ko‘p turkiyzabon shoirlar asarlarini forsiy tilda yozishni afzal ko‘rardi. Navoiy esa turkiy tilning imkoniyatlari bundan kam emasligini dalillar bilan isbotlashga kirishadi.\n\nRisola nafaqat ilmiy, balki ona tiliga muhabbat ruhida yozilgan chaqiriq hamdir.",
      "## So‘z boyligi dalili\n\nNavoiy turkiy tildagi ma’nodosh so‘zlarning nozik farqlarini misol qilib keltiradi. Masalan, yig‘lash holatining turli ko‘rinishlarini ifodalovchi fe’llar: «ingramoq», «singramoq», «siqtamoq» va boshqalar.\n\nMuallif fikricha, bunday nozik ma’no tovlanishlarini boshqa tilda bitta-bitta so‘z bilan berish qiyin. Shuning uchun shoir ona tilida yozsa, fikrini aniqroq va ta’sirliroq ifoda eta oladi.\n\nRisola o‘zbek tilshunosligi tarixidagi muhim manbalardan biri hisoblanadi.",
    ],
  },

  // --- XX asr o‘zbek adabiyoti --------------------------------------------------
  {
    id: "otkan", sec: "xx", title: "O‘tkan kunlar", author: "Abdulla Qodiriy", year: "1925–1926", lang: "uz", copies: 4, color: "#8a5a2b",
    genre: "Roman", src: "retell", tags: "qodiriy otabek kumush roman toshkent margilon",
    note: "O‘zbek adabiyotidagi birinchi roman. Otabek va Kumush muhabbati fonida XIX asr o‘rtalaridagi Turkiston hayoti tasvirlangan. Tanishuv nusxasida romanning boshlanishi qisqacha bayon qilingan.",
    pages: [
      "## Muallif va roman\n\nAbdulla Qodiriy (1894–1938) — o‘zbek realistik romanchiligining asoschisi. «O‘tkan kunlar» 1925–1926-yillarda qismlar holida nashr etilgan.\n\nRomanda XIX asr o‘rtalaridagi Qo‘qon xonligi davri, Toshkent va Marg‘ilon hayoti, xalq turmushi va siyosiy nizolar keng tasvirlangan.\n\nMuallif tarixiy voqealarni oddiy insonlar taqdiri orqali ko‘rsatadi: katta tarix kichik bir oilaning quvonchi va g‘amida aks etadi.",
      "## Otabek va Kumush\n\nToshkentlik savdogar yigit Otabek — Yusufbek hojining o‘g‘li — savdo ishlari bilan Marg‘ilonga keladi. U yerda Mirzakarim qutidorning qizi Kumushni uchratadi va ikki yosh bir-birini sevib qoladi.\n\nTo‘y bo‘ladi, ammo baxt uzoqqa cho‘zilmaydi. Kumushga ko‘z olaytirgan Homid tuhmat va fitna yo‘liga kiradi, yoshlar orasiga ayriliq tushadi.\n\nYozuvchi Otabek obrazida ma’rifatli, halol va vatanparvar yigitni, Kumushda esa nafosat va sadoqat timsolini yaratgan.",
      "## Asarning ahamiyati\n\nRomanning tili jonli xalq tiliga yaqin, voqealar ixcham va ta’sirli bayon qilinadi. Qodiriy qahramonlar ichki dunyosini, oila va jamiyat munosabatlarini chuqur ochib beradi.\n\n«O‘tkan kunlar»da eskicha qarashlar, mutaassiblik va ichki nizolarning xalq boshiga solgan kulfatlari tanqid qilinadi. Shu bilan birga, asarda sevgi, ota-ona hurmati va vatan tuyg‘usi ulug‘lanadi.\n\nRoman ko‘p tillarga tarjima qilingan va o‘zbek adabiyotining oltin fondidan joy olgan.",
    ],
  },
  {
    id: "kecha", sec: "xx", title: "Kecha va kunduz", author: "Cho‘lpon", year: "1936", lang: "uz", copies: 2, color: "#283a5e",
    genre: "Roman", src: "retell", tags: "cholpon zebi roman",
    note: "Cho‘lponning inqilobdan oldingi Turkiston hayoti va ayollar taqdiri haqidagi romani. Tanishuv nusxasida muallif va bosh qahramon Zebi haqida so‘z boradi.",
    pages: [
      "## Muallif haqida\n\nAbdulhamid Sulaymon o‘g‘li Cho‘lpon (1897–1938) — o‘zbek she’riyatining yangilovchisi, nosir, dramaturg va tarjimon. U Andijonda tug‘ilgan.\n\n«Kecha va kunduz» romanining «Kecha» deb nomlangan birinchi qismi 1936-yilda nashr etilgan.\n\nRomanda inqilobdan oldingi Turkistondagi hayot, ayollar taqdiri va jamiyatdagi adolatsizlik tasvirlanadi.",
      "## Zebi taqdiri\n\nRomanning markazida go‘zal va xushovoz qiz Zebi turadi. Uning qo‘shig‘i, quvnoq tabiati atrofdagilarni maftun etadi.\n\nAmmo qizning taqdirini o‘zi emas, boshqalar hal qiladi: uni keksa va boy amaldor Akbarali mingboshiga turmushga berishadi. Mingboshi xonadonidagi hiyla-nayranglar oxir-oqibat fojiaga olib keladi.\n\nCho‘lpon Zebi timsolida huquqsiz ayolning dardini, «kecha» — zulmat davrining og‘irligini ko‘rsatadi va «kunduz» — yorug‘ kunlarga umid bildiradi.",
    ],
  },
  {
    id: "abulfayz", sec: "xx", title: "Abulfayzxon", author: "Abdurauf Fitrat", year: "1924", lang: "uz", copies: 2, color: "#6a2c4d",
    genre: "Tarixiy drama", src: "retell", tags: "fitrat buxoro drama tragediya jadid",
    note: "Buxorolik ma’rifatparvar Fitratning XVIII asr Buxorosidagi hokimiyat kurashi haqidagi tragediyasi. Tanishuv nusxasida muallif va asar mazmuni haqida so‘z boradi.",
    pages: [
      "## Buxorolik ma’rifatparvar\n\nAbdurauf Fitrat (1886–1938) Buxoroda tug‘ilgan. U jadidchilik harakatining yetakchilaridan biri, shoir, dramaturg, adabiyotshunos va tilshunos olim edi.\n\nFitrat Buxoro madrasalarida, so‘ng Istanbulda tahsil oldi. Uning «Munozara», «Hind sayyohi bayonoti» kabi asarlari ma’rifat va islohot g‘oyalarini targ‘ib qilgan.\n\nFitrat o‘zbek tili grammatikasi va adabiyot nazariyasiga oid ilk ilmiy darsliklar muallifi hamdir.",
      "## «Abulfayzxon» tragediyasi\n\nDrama XVIII asr Buxorosida kechadi. Ashtarxoniylar sulolasidan bo‘lgan Abulfayzxon zaif hukmdor: davlatni aslida saroy amaldorlari boshqaradi.\n\nTaxt atrofida hokimiyat uchun shafqatsiz kurash boradi: fitna, xiyonat va qon to‘kish bir-birini ergashtiradi. Har bir zolim o‘z navbatida boshqa bir zolimning qurboniga aylanadi.\n\nFitrat zulm va ochko‘zlik oxir-oqibat davlatni ham, insonni ham halokatga olib borishini ko‘rsatadi. Drama o‘zbek tragediya janrining ilk namunalaridan biri hisoblanadi.",
    ],
  },

  // --- Jahon adabiyoti ------------------------------------------------------------
  {
    id: "sonnets", sec: "jahon", title: "Sonnets", author: "William Shakespeare", year: "1609", lang: "en", copies: 3, color: "#3d2b56",
    genre: "Poetry", src: "text", tags: "shekspir sonet she'r ingliz",
    note: "Shekspirning 154 sonetidan iborat to‘plam. Tanishuv nusxasida mashhur 18-sonet asl ingliz tilida va sonet shakli haqida izoh berilgan.",
    pages: [
      "## Sonnet 18\n\nShall I compare thee to a summer’s day?\nThou art more lovely and more temperate:\nRough winds do shake the darling buds of May,\nAnd summer’s lease hath all too short a date;\nSometime too hot the eye of heaven shines,\nAnd often is his gold complexion dimm’d;\nAnd every fair from fair sometime declines,\nBy chance or nature’s changing course untrimm’d;\nBut thy eternal summer shall not fade,\nNor lose possession of that fair thou ow’st;\nNor shall death brag thou wander’st in his shade,\nWhen in eternal lines to time thou grow’st:\n    So long as men can breathe or eyes can see,\n    So long lives this, and this gives life to thee.",
      "## About the sonnet form\n\nA Shakespearean sonnet has fourteen lines written in iambic pentameter. The lines fall into three quatrains and a closing couplet, rhymed ABAB CDCD EFEF GG.\n\nThe quatrains usually develop an idea, while the couplet turns it or sums it up. In Sonnet 18 the poet argues that a summer’s day fades, but the beloved will live on in “eternal lines” — the poem itself.\n\nShakespeare’s 154 sonnets were first published together in 1609.",
    ],
  },
  {
    id: "pushkin", sec: "jahon", title: "Стихотворения", author: "Александр Пушкин", year: "1825–1829", lang: "ru", copies: 3, color: "#1f4e5f",
    genre: "Лирика", src: "text", tags: "pushkin she'r rus lirika",
    note: "Pushkin lirikasidan namunalar asl rus tilida: «К ***» («Я помню чудное мгновенье…», 1825) va «Зимнее утро» (1829) she’rining birinchi bandi.",
    pages: [
      "## К ***\n\nЯ помню чудное мгновенье:\nПередо мной явилась ты,\nКак мимолетное виденье,\nКак гений чистой красоты.\n\nВ томленьях грусти безнадежной,\nВ тревогах шумной суеты,\nЗвучал мне долго голос нежный\nИ снились милые черты.\n\nШли годы. Бурь порыв мятежный\nРассеял прежние мечты,\nИ я забыл твой голос нежный,\nТвои небесные черты.",
      "## К *** (окончание)\n\nВ глуши, во мраке заточенья\nТянулись тихо дни мои\nБез божества, без вдохновенья,\nБез слез, без жизни, без любви.\n\nДуше настало пробужденье:\nИ вот опять явилась ты,\nКак мимолетное виденье,\nКак гений чистой красоты.\n\nИ сердце бьется в упоенье,\nИ для него воскресли вновь\nИ божество, и вдохновенье,\nИ жизнь, и слезы, и любовь.",
      "## Зимнее утро\n\nМороз и солнце; день чудесный!\nЕще ты дремлешь, друг прелестный —\nПора, красавица, проснись:\nОткрой сомкнуты негой взоры\nНавстречу северной Авроры,\nЗвездою севера явись!\n\nСтихотворение написано в 1829 году. Яркое зимнее утро противопоставлено вчерашней вьюге: поэт зовёт подругу из тёплого дома на санную прогулку по сверкающим полям.",
    ],
  },
  {
    id: "lermontov", sec: "jahon", title: "Стихотворения", author: "Михаил Лермонтов", year: "1832", lang: "ru", copies: 2, color: "#20344f",
    genre: "Лирика", src: "text", tags: "lermontov parus she'r rus",
    note: "Lermontovning «Парус» she’ri asl rus tilida va u haqida qisqa izoh.",
    pages: [
      "## Парус\n\nБелеет парус одинокой\nВ тумане моря голубом!..\nЧто ищет он в стране далекой?\nЧто кинул он в краю родном?..\n\nИграют волны — ветер свищет,\nИ мачта гнется и скрыпит...\nУвы! он счастия не ищет\nИ не от счастия бежит!\n\nПод ним струя светлей лазури,\nНад ним луч солнца золотой...\nА он, мятежный, просит бури,\nКак будто в бурях есть покой!",
      "## О стихотворении\n\n«Парус» написан в 1832 году, когда Лермонтову было семнадцать лет.\n\nОдинокий парус в морском тумане — образ мятежной души. Каждая строфа построена на противопоставлении: первые две строки рисуют картину моря, последние две — внутренний мир героя.\n\nГерой не ищет счастья и не бежит от него: ему нужна буря, борьба, движение. В этом — один из главных мотивов всей лирики Лермонтова.",
    ],
  },
  {
    id: "frost", sec: "jahon", title: "Mountain Interval", author: "Robert Frost", year: "1916", lang: "en", copies: 2, color: "#3f5a2a",
    genre: "Poetry", src: "text", tags: "frost road not taken she'r ingliz",
    note: "Robert Frostning 1916-yilgi to‘plami. Tanishuv nusxasida mashhur «The Road Not Taken» she’ri asl tilda va u haqida izoh berilgan.",
    pages: [
      "## The Road Not Taken\n\nTwo roads diverged in a yellow wood,\nAnd sorry I could not travel both\nAnd be one traveler, long I stood\nAnd looked down one as far as I could\nTo where it bent in the undergrowth;\n\nThen took the other, as just as fair,\nAnd having perhaps the better claim,\nBecause it was grassy and wanted wear;\nThough as for that the passing there\nHad worn them really about the same,\n\nAnd both that morning equally lay\nIn leaves no step had trodden black.\nOh, I kept the first for another day!\nYet knowing how way leads on to way,\nI doubted if I should ever come back.\n\nI shall be telling this with a sigh\nSomewhere ages and ages hence:\nTwo roads diverged in a wood, and I—\nI took the one less traveled by,\nAnd that has made all the difference.",
      "## About the poem\n\n“The Road Not Taken” opens Frost’s 1916 collection Mountain Interval.\n\nThe traveller admits that the two roads were worn “really about the same”, yet imagines that one day he will tell the story with a sigh, as if his choice had made all the difference. Readers still argue whether the poem praises bold choices or gently mocks the stories we tell about them.\n\nRobert Frost (1874–1963) won the Pulitzer Prize for Poetry four times.",
    ],
  },

  // --- Tarix ---------------------------------------------------------------------
  {
    id: "narshaxiy", sec: "tarix", title: "Buxoro tarixi", author: "Abu Bakr Narshaxiy", year: "943–944", lang: "uz", copies: 2, color: "#6b4423",
    genre: "Tarixiy asar", src: "retell", tags: "narshaxiy buxoro tarix somoniylar",
    note: "Buxoro haqidagi eng qadimgi mahalliy tarixiy asarlardan biri. Tanishuv nusxasida muallif, asarning taqdiri va mazmuni haqida so‘z boradi.",
    pages: [
      "## Muallif va asar\n\nAbu Bakr Muhammad ibn Ja’far Narshaxiy (899–959) — Buxoro yaqinidagi Narshax qishlog‘idan chiqqan tarixchi. U «Buxoro tarixi» asarini 943–944-yillarda Somoniylar amiri Nuh ibn Nasrga bag‘ishlab arab tilida yozgan.\n\nAsarning arabcha asl nusxasi bizgacha yetib kelmagan. XII asrda Abu Nasr Qubaviy uni fors tiliga qisqartirib tarjima qilgan va o‘zidan qo‘shimchalar kiritgan. Bugun biz asarni ana shu tahrirlar orqali bilamiz.",
      "## Asar mazmuni\n\nKitobda Buxoro shahrining paydo bo‘lishi haqidagi rivoyatlar, uning atrofidagi qishloqlar, ariqlar va bozorlar, shahar devorlari va darvozalari tasvirlangan.\n\nMuallif Buxoro hukmdorlari, arablar istilosi, shaharda islom tarqalishi va Somoniylar davri voqealarini hikoya qiladi. Ayniqsa Ismoil Somoniyning adolati va shahar obodonchiligiga qo‘shgan hissasi alohida ta’kidlanadi.\n\n«Buxoro tarixi» Markaziy Osiyo tarixiga oid eng qadimgi mahalliy manbalardan biri sifatida qadrlanadi.",
    ],
  },
  {
    id: "somoniylar", sec: "tarix", title: "Somoniylar davlati", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#8b6a2e",
    genre: "O‘quv qo‘llanma", src: "course", tags: "somoniylar ismoil somoniy buxoro tarix",
    note: "IX–X asrlarda poytaxti Buxoro bo‘lgan Somoniylar davlati: tashkil topishi, ilm-fan va madaniyati.",
    pages: [
      "## Davlatning tashkil topishi\n\nSomoniylar sulolasi IX–X asrlarda Movarounnahr va Xurosonda hukmronlik qilgan. Sulola asoschilari Somonxudot avlodlari bo‘lib, ular dastlab Abbosiylar xalifaligi tarkibida turli viloyatlarni boshqargan.\n\nIsmoil Somoniy (849–907) davrida davlat amalda mustaqil kuchga aylandi. U 900-yilda Safforiylar hukmdori Amr ibn Laysni yengib, Xurosonni ham o‘z qo‘l ostiga oldi.\n\nDavlat poytaxti Buxoro edi.",
      "## Ilm-fan va madaniyat\n\nSomoniylar davrida Buxoro Sharqning yirik ilm-madaniyat markaziga aylandi. Saroy kutubxonasi o‘z davrining eng boy kitob xazinalaridan biri bo‘lgan: yosh Ibn Sino ham undan foydalangan.\n\nBu davrda fors-tojik tilidagi adabiyot gullab-yashnadi, Rudakiy kabi shoirlar ijod qildi. Shaharlarda masjid, madrasa, karvonsaroy va hammomlar qurildi.\n\nIsmoil Somoniy maqbarasi o‘sha davrdan qolgan yodgorlikdir. Somoniylar hukmronligi 999-yilda Qoraxoniylar Buxoroni egallashi bilan tugadi.",
    ],
  },
  {
    id: "ipakyoli", sec: "tarix", title: "Buyuk Ipak yo‘li", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 2, color: "#a0522d",
    genre: "O‘quv qo‘llanma", src: "course", tags: "ipak yo'li savdo karvon buxoro samarqand",
    note: "Xitoydan O‘rta yer dengizigacha cho‘zilgan karvon yo‘llari va ularda Buxoroning o‘rni.",
    pages: [
      "## Nomi va yo‘nalishlari\n\n«Buyuk Ipak yo‘li» atamasini XIX asrda nemis geografi Ferdinand fon Rixtgofen fanga kiritgan. Bu Xitoydan O‘rta yer dengizigacha cho‘zilgan karvon yo‘llari tarmog‘ining umumiy nomidir.\n\nYo‘llar Markaziy Osiyo orqali o‘tgan: Samarqand, Buxoro, Marv, Xorazm shaharlari savdo va hunarmandchilik markazlariga aylangan.\n\nKarvonlar ipak, chinni, ziravor, qog‘oz, shisha, gilam va ko‘plab boshqa mollarni tashigan.",
      "## G‘oyalar yo‘li\n\nIpak yo‘li orqali faqat mollar emas, bilim va g‘oyalar ham tarqaldi. Qog‘oz tayyorlash usuli, astronomik va matematik bilimlar, dinlar, musiqa va tibbiyot tajribasi xalqdan xalqqa o‘tdi.\n\nYo‘l bo‘ylab karvonsaroylar qurilgan: savdogarlar dam olgan, tuyalar boqilgan, yangiliklar almashilgan.\n\nBuxoro bu tarmoqning muhim chorrahasi bo‘lgan. Shahardagi savdo toqlari — Toqi Zargaron, Toqi Telpakfurushon, Toqi Sarrofon — o‘sha savdo hayotining bugungacha saqlangan guvohlaridir.",
    ],
  },

  // --- Matematika -----------------------------------------------------------------
  {
    id: "limit", sec: "matem", title: "Oliy matematika: limit va hosila", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 4, color: "#1d4e89",
    genre: "O‘quv qo‘llanma", src: "course", tags: "matematika limit hosila analiz",
    note: "Matematik analizning ikki asosiy tushunchasi — limit va hosila. Misollar, qoidalar va mustaqil ish uchun mashqlar.",
    pages: [
      "## 1. Funksiya limiti\n\nAgar x argument a soniga yaqinlashganda f(x) qiymatlari L soniga istalgancha yaqinlashsa, L soni f(x) funksiyaning x → a dagi limiti deyiladi:\n\nlim f(x) = L,  x → a.\n\nMisol: f(x) = (x² − 1)/(x − 1). x = 1 da funksiya aniqlanmagan, ammo x ≠ 1 da f(x) = x + 1. Demak, x → 1 da limit 2 ga teng.\n\nAjoyib limitlar:\nlim (sin x)/x = 1,  x → 0;\nlim (1 + 1/n)ⁿ = e ≈ 2,718,  n → ∞.",
      "## 2. Hosila tushunchasi\n\nf(x) funksiyaning x nuqtadagi hosilasi — orttirmalar nisbatining limiti:\n\nf′(x) = lim [f(x + h) − f(x)] / h,  h → 0.\n\nGeometrik ma’nosi: hosila — grafikka shu nuqtada o‘tkazilgan urinmaning burchak koeffitsiyenti. Fizik ma’nosi: agar s(t) — yo‘l bo‘lsa, s′(t) — oniy tezlik.\n\nMisol: f(x) = x². Unda [(x + h)² − x²]/h = 2x + h → 2x. Demak, (x²)′ = 2x.",
      "## 3. Asosiy qoidalar va mashq\n\n(c)′ = 0;  (xⁿ)′ = n·xⁿ⁻¹;\n(u + v)′ = u′ + v′;  (u·v)′ = u′v + uv′;\n(sin x)′ = cos x;  (eˣ)′ = eˣ.\n\nMasala. Jism s(t) = 5t² + 2t qonun bo‘yicha harakatlanadi (s — metr, t — soniya). t = 3 s dagi tezlikni toping.\n\nYechim: v(t) = s′(t) = 10t + 2, v(3) = 32 m/s.\n\nMustaqil ish: f(x) = x³ − 3x funksiyaning hosilasi nolga teng bo‘ladigan nuqtalarni toping. (Javob: x = ±1.)",
    ],
  },
  {
    id: "xorazmiy", sec: "matem", title: "Al-jabr val-muqobala", author: "Muhammad al-Xorazmiy", year: "IX asr", lang: "uz", copies: 2, color: "#2c5f2d",
    genre: "Ilmiy risola", src: "retell", tags: "xorazmiy algebra algoritm tenglama",
    note: "Algebra faniga asos solgan risola. Tanishuv nusxasida asar tarixi va Xorazmiyning mashhur tenglamani yechish usuli bayon qilingan.",
    pages: [
      "## Algebra qanday tug‘ildi\n\nMuhammad ibn Muso al-Xorazmiy (taxm. 783–850) — Xorazmda tug‘ilgan buyuk olim. U Bag‘doddagi «Bayt ul-hikma» («Donishmandlar uyi») ilmiy markazida faoliyat yuritgan.\n\nUning «Al-kitob al-muxtasar fi hisob al-jabr val-muqobala» risolasi tenglamalarni yechishning muntazam usullarini bayon qilgan ilk asarlardan biridir.\n\n«Al-jabr» so‘zidan «algebra», olimning lotincha «Algoritmi» shaklidagi ismidan esa «algoritm» atamasi kelib chiqqan.",
      "## «Kvadrat va o‘nta ildiz»\n\nXorazmiy tenglamalarni so‘z bilan yozgan. Uning mashhur misoli: «Kvadrat va o‘nta ildiz o‘ttiz to‘qqizga teng». Bugungi yozuvda:\n\nx² + 10x = 39.\n\nYechish usuli — kvadratni to‘ldirish. Ildizlar sonining yarmi 5 ni o‘ziga ko‘paytiramiz: 25. Uni 39 ga qo‘shamiz: 64. Ildizi 8. Undan 5 ni ayiramiz: 3. Demak, x = 3; haqiqatan ham, (x + 5)² = 64.\n\n«Al-jabr» — ayirilgan hadni tenglamaning boshqa tomoniga o‘tkazib «tiklash», «al-muqobala» esa o‘xshash hadlarni «qarama-qarshi qo‘yib» qisqartirish demakdir.",
    ],
  },
  {
    id: "ehtimol", sec: "matem", title: "Ehtimollar nazariyasi va statistika", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#5a2a6e",
    genre: "O‘quv qo‘llanma", src: "course", tags: "ehtimol statistika mediana moda",
    note: "Klassik ehtimol, o‘rta qiymat, mediana va moda — misollar va qiziqarli paradoks bilan.",
    pages: [
      "## Klassik ehtimol\n\nTajribaning n ta teng imkoniyatli natijasidan m tasi A hodisaga qulaylik tug‘dirsa, A hodisaning ehtimoli:\n\nP(A) = m / n.\n\nMisol 1. O‘yin kubigi tashlanganda juft son tushish ehtimoli: 3/6 = 0,5.\n\nMisol 2. Ikki kubik tashlanganda ochkolar yig‘indisi 7 bo‘lishi: qulay holatlar (1;6), (2;5), (3;4), (4;3), (5;2), (6;1) — 6 ta, jami 36 ta. P = 6/36 = 1/6.\n\nEhtimol har doim 0 va 1 oralig‘ida bo‘ladi.",
      "## Statistikaning asosiy ko‘rsatkichlari\n\nGuruhdagi 7 talabaning test ballari: 62, 70, 70, 75, 81, 88, 95.\n\nO‘rta arifmetik: 541 / 7 ≈ 77,3.\nMediana (tartiblangan qatorning o‘rtasi): 75.\nModa (eng ko‘p uchraydigan qiymat): 70.\n\nQiziqarli fakt — «tug‘ilgan kunlar paradoksi»: xonada atigi 23 kishi bo‘lsa, ulardan kamida ikkitasining tug‘ilgan kuni bir kunga to‘g‘ri kelish ehtimoli 50 foizdan oshadi. Sezgi aldaydi, hisob esa yo‘q!",
    ],
  },

  // --- Fizika va astronomiya ----------------------------------------------------
  {
    id: "mexanika", sec: "fizika", title: "Mexanika asoslari", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#7a3b12",
    genre: "O‘quv qo‘llanma", src: "course", tags: "fizika nyuton mexanika erkin tushish",
    note: "Nyuton qonunlari va erkin tushish — tushuntirish va yechilgan masala bilan.",
    pages: [
      "## Nyuton qonunlari\n\nIsaak Nyuton 1687-yilda «Natural falsafaning matematik asoslari» asarida mexanikaning uchta asosiy qonunini bayon qildi.\n\n1-qonun (inersiya). Jismga boshqa jismlar ta’sir qilmasa yoki ta’sirlar muvozanatlashsa, u tinch holatini yoki to‘g‘ri chiziqli tekis harakatini saqlaydi.\n\n2-qonun. Jism olgan tezlanish unga ta’sir etuvchi kuchga to‘g‘ri, massasiga teskari proporsional: F = m·a.\n\n3-qonun. Ikki jism bir-biriga kattaligi teng, yo‘nalishi qarama-qarshi kuchlar bilan ta’sir qiladi.",
      "## Erkin tushish\n\nYer sirti yaqinida havo qarshiligi hisobga olinmasa, barcha jismlar bir xil tezlanish bilan tushadi: g ≈ 9,8 m/s².\n\nTushish vaqti: t = √(2h / g).\n\nMasala. Tosh 20 m balandlikdan boshlang‘ich tezliksiz tushdi. U qancha vaqtda yerga yetadi va urilish oldidagi tezligi qancha?\n\nYechim: t = √(2·20 / 9,8) ≈ 2,02 s; v = g·t ≈ 19,8 m/s.\n\nE’tibor bering: natija toshning massasiga bog‘liq emas. Buni birinchi bo‘lib Galiley tajribalar orqali asoslagan.",
    ],
  },
  {
    id: "ulugbek", sec: "fizika", title: "Ziji jadidi Ko‘ragoniy", author: "Mirzo Ulug‘bek", year: "XV asr", lang: "uz", copies: 2, color: "#162f5b",
    genre: "Astronomik jadvallar", src: "retell", tags: "ulug'bek astronomiya rasadxona yulduz samarqand",
    note: "Ulug‘bek rasadxonasida tuzilgan mashhur astronomik jadvallar. Tanishuv nusxasida rasadxona va asar haqida so‘z boradi.",
    pages: [
      "## Samarqand rasadxonasi\n\nMirzo Ulug‘bek (1394–1449) — Amir Temurning nabirasi, Movarounnahr hukmdori va buyuk astronom. U 1420-yillarda Samarqanddagi Ko‘hak tepaligida o‘z davrining eng yirik rasadxonasini qurdirgan.\n\nRasadxonaning asosiy asbobi — ulkan meridian sekstanti bo‘lgan. Uning yer ostidagi qismi bugun ham saqlanib qolgan.\n\nUlug‘bek Buxoro va Samarqandda madrasalar ham qurdirgan. Buxorodagi Ulug‘bek madrasasi (1417) shaharning eng qadimgi madrasalaridan biridir.",
      "## «Ziji jadidi Ko‘ragoniy»\n\nRasadxonadagi kuzatishlar natijasi — «Ziji jadidi Ko‘ragoniy» («Ko‘ragoniyning yangi astronomik jadvallari»). Asarda 1018 ta yulduzning o‘rni aniqlangan katalog bor.\n\nUlug‘bek va uning shogirdlari yulduz yilining davomiyligini 365 kun 6 soat 10 daqiqa 8 soniya deb hisoblashgan. Bu zamonaviy qiymatdan bor-yo‘g‘i bir daqiqacha farq qiladi.\n\nAsar keyinchalik lotin tiliga tarjima qilinib, Yevropa olimlari tomonidan ham yuqori baholangan.",
    ],
  },

  // --- Axborot texnologiyalari ---------------------------------------------------
  {
    id: "algoritm", sec: "it", title: "Algoritmlar va dasturlash asoslari", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 4, color: "#0f5257",
    genre: "O‘quv qo‘llanma", src: "course", tags: "algoritm dasturlash javascript qidiruv",
    note: "Algoritm tushunchasi va xossalari, ikkilik qidiruv algoritmi (JavaScript kodi bilan) va mashqlar.",
    pages: [
      "## Algoritm nima?\n\nAlgoritm — qo‘yilgan masalani yechish uchun bajariladigan amallarning aniq va tartiblangan ketma-ketligi.\n\nAlgoritmning asosiy xossalari:\n• diskretlik — alohida qadamlardan iborat;\n• aniqlik — har bir qadam bir ma’noli;\n• tushunarlilik — ijrochi bajara oladi;\n• natijaviylik — chekli qadamda natijaga olib keladi;\n• ommaviylik — bir turdagi masalalar sinfiga qo‘llanadi.\n\nAlgoritm so‘z bilan, blok-sxema bilan yoki dasturlash tilida yozilishi mumkin.",
      "## Ikkilik qidiruv\n\nTartiblangan ro‘yxatda har safar o‘rtadagi element bilan solishtirib, qidiruv sohasini ikki baravar qisqartiramiz.\n\n```\nfunction binarySearch(a, x) {\n  let lo = 0, hi = a.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (a[mid] === x) return mid;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}\n```\n\nMillion elementli ro‘yxatda chiziqli qidiruv million qadamgacha, ikkilik qidiruv esa ko‘pi bilan 20 qadam talab qiladi: O(log n).",
      "## Kutubxonadagi algoritm\n\nKutubxona katalogi ham algoritm asosida ishlaydi. Kitoblar bo‘lim shifri va muallif familiyasi bo‘yicha tartiblanadi, shuning uchun javondan kerakli kitobni tez topish mumkin.\n\nMashqlar:\n1. Ro‘yxatdagi eng katta sonni topadigan algoritmni blok-sxemada tasvirlang.\n2. 1 dan n gacha sonlar yig‘indisini sikl bilan va n(n + 1)/2 formulasi bilan hisoblang, natijalarni solishtiring.\n3. 1024 ta elementli tartiblangan ro‘yxatda ikkilik qidiruv ko‘pi bilan necha qadamda tugaydi? (Javob: 11.)",
    ],
  },
  {
    id: "tarmoq", sec: "it", title: "Kompyuter tarmoqlari", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 2, color: "#23395b",
    genre: "O‘quv qo‘llanma", src: "course", tags: "tarmoq internet tcp ip dns http",
    note: "Tarmoq turlari, TCP/IP steki, IP-manzil va DNS — sayt ochilganda nima sodir bo‘lishi.",
    pages: [
      "## Tarmoq turlari va TCP/IP\n\nKompyuter tarmog‘i — ma’lumot almashish uchun o‘zaro ulangan qurilmalar majmui. Qamrovi bo‘yicha: LAN (lokal), MAN (shahar), WAN (global) tarmoqlar.\n\nInternet TCP/IP protokollar steki asosida ishlaydi. Uning to‘rt sathi:\n1. Kanal sathi — Ethernet, Wi-Fi;\n2. Tarmoq sathi — IP, marshrutlash;\n3. Transport sathi — TCP (ishonchli) va UDP (tezkor);\n4. Ilova sathi — HTTP, DNS, SMTP va boshqalar.",
      "## IP-manzil va DNS\n\nIPv4 manzili 32 bitdan iborat va to‘rtta o‘nlik son bilan yoziladi, masalan: 192.168.1.10. Har bir son 0 dan 255 gacha bo‘ladi. IPv6 manzillari esa 128 bitli.\n\nOdamlar raqamlarni emas, nomlarni eslaydi. DNS (domen nomlari tizimi) sayt nomini IP-manzilga aylantirib beradi.\n\nBrauzerda sayt ochilganda: DNS so‘rovi → TCP ulanish → (HTTPS bo‘lsa, TLS shifrlash) → HTTP so‘rovi → server javobi. Bularning barchasi soniyaning ulushlarida bajariladi.",
    ],
  },
  {
    id: "si", sec: "it", title: "Sun’iy intellekt asoslari", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#3b1f5e",
    genre: "O‘quv qo‘llanma", src: "course", tags: "sun'iy intellekt ai mashinali o'qitish neyron",
    note: "Sun’iy intellekt tarixi, mashinali o‘qitish turlari va SI vositalaridan mas’uliyat bilan foydalanish bo‘yicha maslahatlar.",
    pages: [
      "## Sun’iy intellekt nima?\n\nSun’iy intellekt (SI) — odatda inson aqlini talab qiladigan vazifalarni — nutqni tushunish, tasvirni tanish, qaror qabul qilishni — bajaruvchi kompyuter tizimlari sohasi.\n\n1950-yilda Alan Tyuring «Mashina fikrlay oladimi?» degan savolni qo‘yib, mashhur «Tyuring testi»ni taklif qildi.\n\n«Sun’iy intellekt» atamasi esa 1956-yilda Dartmut konferensiyasida paydo bo‘ldi.",
      "## Mashinali o‘qitish\n\nZamonaviy SI asosan ma’lumotlardan o‘rganadi. Asosiy yondashuvlar:\n• nazoratli o‘qitish — javoblari ma’lum misollardan o‘rganish (masalan, xatlarni «spam» va «spam emas»ga ajratish);\n• nazoratsiz o‘qitish — ma’lumotdagi yashirin guruhlarni topish;\n• mustahkamlovchi o‘qitish — mukofot va jazo orqali harakat strategiyasini o‘rganish.\n\nNeyron tarmoqlar ko‘plab sodda «neyron»lardan tashkil topgan qatlamlardir. Ular tasvir, nutq va matn bilan ishlashda katta yutuqlarga erishdi.",
      "## Mas’uliyat bilan foydalanish\n\nSI natijalari u o‘rgangan ma’lumotlar sifatiga bog‘liq: ma’lumotdagi xato yoki noxolislik modelga ham o‘tadi. Shuning uchun SI javoblarini tanqidiy tekshirish muhim.\n\nTalaba uchun maslahatlar:\n• SIdan g‘oya va tushuntirish olishda foydalaning, lekin xulosani o‘zingiz chiqaring;\n• faktlarni kitob va ishonchli manbalar bilan tekshiring;\n• shaxsiy ma’lumotlaringizni ehtiyot qiling;\n• ilmiy ishlarda foydalanilgan vositalarni ochiq ko‘rsating.",
    ],
  },

  // --- Iqtisodiyot va turizm -----------------------------------------------------
  {
    id: "iqtisod", sec: "iqtisod", title: "Iqtisodiyot nazariyasi", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#2e5e4e",
    genre: "O‘quv qo‘llanma", src: "course", tags: "iqtisodiyot talab taklif muvozanat narx",
    note: "Talab va taklif qonunlari, bozor muvozanati va uni hisoblashga doir yechilgan masala.",
    pages: [
      "## Talab va taklif\n\nTalab — xaridorlar ma’lum narxda sotib olishga tayyor bo‘lgan tovar miqdori. Talab qonuni: boshqa sharoitlar o‘zgarmasa, narx oshganda talab miqdori kamayadi.\n\nTaklif — sotuvchilar ma’lum narxda bozorga chiqarishga tayyor bo‘lgan tovar miqdori. Taklif qonuni: narx oshganda taklif miqdori ortadi.\n\nTalab va taklif egri chiziqlari kesishgan nuqta bozor muvozanatini beradi: bu narxda sotilmoqchi va sotib olinmoqchi bo‘lgan miqdor teng.",
      "## Muvozanatni hisoblash\n\nMasala. Kitob bozorida talab funksiyasi Qd = 100 − 2P, taklif funksiyasi Qs = 20 + 2P (P — ming so‘m, Q — dona). Muvozanat narx va miqdorni toping.\n\nYechim: Qd = Qs ⇒ 100 − 2P = 20 + 2P ⇒ 4P = 80 ⇒ P = 20.\nQ = 100 − 2·20 = 60.\n\nDemak, muvozanat narx — 20 ming so‘m, miqdor — 60 dona.\n\nSavol: narx 25 ming so‘m qilib belgilansa-chi? Qd = 50, Qs = 70: bozorda 20 dona ortiqcha tovar — taklif ortiqchaligi yuzaga keladi.",
    ],
  },
  {
    id: "turizm", sec: "iqtisod", title: "Turizm asoslari: Buxoro yo‘nalishlari", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 2, color: "#b0702a",
    genre: "O‘quv qo‘llanma", src: "course", tags: "turizm buxoro gid yo'nalish",
    note: "Turizm turlari va iqtisodiy ahamiyati, Buxoro bo‘ylab bir kunlik piyoda yo‘nalish namunasi.",
    pages: [
      "## Turizm turlari\n\nTurizm — insonlarning dam olish, bilim olish, davolanish yoki ish maqsadida doimiy yashash joyidan vaqtincha boshqa joyga safar qilishi.\n\nAsosiy turlari: madaniy-tarixiy, ziyorat, ekoturizm, gastronomik, ishbilarmonlik, sog‘lomlashtirish va sport turizmi.\n\nTurizm xizmatlar eksporti hisoblanadi: mehmon pul sarflaydi, mahalliy aholi esa ish o‘rni va daromadga ega bo‘ladi. Buxoroning tarixiy markazi 1993-yilda YUNESKO Butunjahon merosi ro‘yxatiga kiritilgan.",
      "## Bir kunlik piyoda yo‘nalish\n\n1. Ismoil Somoniy maqbarasi.\n2. Ark qal’asi — Buxoro hukmdorlarining qarorgohi.\n3. Poi Kalon ansambli: Minorai Kalon, Kalon masjidi, Mir Arab madrasasi.\n4. Savdo toqlari — hunarmandlar ustaxonalari.\n5. Labi hovuz ansambli — choyxona va kechki dam olish.\n\nGid uchun maslahat: yo‘nalishni ertalab salqinda boshlang, har bir obida uchun 2–3 ta qiziqarli rivoyat tayyorlab qo‘ying va mehmonlarga mahalliy hunarmandlar ishini ko‘rsating.",
    ],
  },

  // --- Tillar va tilshunoslik ----------------------------------------------------
  {
    id: "english", sec: "til", title: "English Grammar in Practice", author: ARM, year: "Study guide", lang: "en", copies: 3, color: "#8c1c13",
    genre: "Study guide", src: "course", tags: "ingliz tili grammar present simple continuous",
    note: "Present Simple va Present Continuous zamonlari: qoidalar, misollar va javoblari bilan mashqlar (ingliz tilida).",
    pages: [
      "## Unit 1. Present Simple\n\nWe use the Present Simple for habits, facts and timetables.\n\nI read every evening.\nShe works in the university library.\nThe library opens at nine.\n\nForm: I / you / we / they read — he / she / it reads.\nQuestions: Do you read? Does she work?\nNegatives: I don’t read. He doesn’t work.\n\nTime words: always, usually, often, sometimes, never, every day.",
      "## Unit 2. Present Continuous\n\nWe use the Present Continuous for actions happening now or around now.\n\nI am reading a novel at the moment.\nThey are studying for an exam this week.\n\nForm: am / is / are + verb-ing.\n\nCompare:\nShe reads a lot. (habit)\nShe is reading a lot these days. (temporary)\n\nSome verbs are rarely used in the continuous: know, like, want, believe, understand.\nI know the answer. (not “I am knowing”)",
      "## Practice\n\nPut the verbs in the correct form.\n\n1. Look! The librarian ___ (carry) a lot of books.\n2. Our library ___ (have) a reading hall.\n3. I usually ___ (not / study) on Sundays.\n4. What ___ you ___ (read) right now?\n5. Water ___ (boil) at 100 °C.\n\nAnswers: 1 is carrying; 2 has; 3 don’t study; 4 are … reading; 5 boils.",
    ],
  },
  {
    id: "imlo", sec: "til", title: "O‘zbek tili: imlo qoidalari", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#2a6f97",
    genre: "O‘quv qo‘llanma", src: "course", tags: "o'zbek tili imlo alifbo lotin",
    note: "Lotin yozuviga asoslangan o‘zbek alifbosi, tutuq belgisi, qo‘shib va ajratib yozish qoidalari.",
    pages: [
      "## Lotin yozuviga asoslangan alifbo\n\nAmaldagi o‘zbek alifbosi 1995-yilda qabul qilingan va 29 ta harfdan iborat:\n\nA a, B b, D d, E e, F f, G g, H h, I i, J j, K k, L l, M m, N n, O o, P p, Q q, R r, S s, T t, U u, V v, X x, Y y, Z z, O‘ o‘, G‘ g‘, Sh sh, Ch ch, Ng ng.\n\nBundan tashqari, tutuq belgisi (’) ishlatiladi: ma’no, san’at, ta’lim, mas’ul.\n\nE’tibor bering: o‘ va g‘ harflaridagi belgi (‘) tutuq belgisidan (’) farq qiladi.",
      "## Qo‘shib va ajratib yozish\n\nHar, hech so‘zlari bilan kelgan birikmalar ajratib yoziladi: har kim, har narsa, hech kim, hech qachon.\n\nKo‘makchi fe’lli birikmalar ajratib yoziladi: o‘qib chiqdi, yozib qo‘ydi, olib keldi.\n\nJuft va takroriy so‘zlar chiziqcha bilan yoziladi: ota-ona, kitob-daftar, asta-sekin, katta-katta, oz-oz.\n\nMashq: to‘g‘ri yozing — «hechkim», «kitobdaftar», «o‘qibchiqdi». (Javob: hech kim, kitob-daftar, o‘qib chiqdi.)",
    ],
  },
  {
    id: "russkiy", sec: "til", title: "Русский язык: падежи", author: ARM, year: "Учебное пособие", lang: "ru", copies: 2, color: "#4a2f20",
    genre: "Учебное пособие", src: "course", tags: "rus tili kelishik padej",
    note: "Rus tilidagi oltita kelishik, ularning savollari va mashq (rus tilida).",
    pages: [
      "## Шесть падежей\n\nВ русском языке шесть падежей. Каждый отвечает на свои вопросы:\n\nИменительный — кто? что?\nРодительный — кого? чего?\nДательный — кому? чему?\nВинительный — кого? что?\nТворительный — кем? чем?\nПредложный — о ком? о чём?\n\nСклонение слова «книга»:\nкнига — нет книги — дать книге — читать книгу — доволен книгой — думать о книге.",
      "## Упражнение\n\nПоставьте слова в скобках в нужный падеж.\n\n1. Я взял в библиотеке новую (книга).\n2. Мы долго говорили о (библиотека).\n3. Студент подошёл к (библиотекарь).\n4. У меня нет (читательский билет).\n5. Она пишет (ручка).\n\nОтветы: 1 книгу; 2 библиотеке; 3 библиотекарю; 4 читательского билета; 5 ручкой.",
    ],
  },

  // --- Pedagogika va psixologiya -------------------------------------------------
  {
    id: "avloniy", sec: "pedagog", title: "Turkiy guliston yoxud axloq", author: "Abdulla Avloniy", year: "1913", lang: "uz", copies: 3, color: "#556b2f",
    genre: "Axloq darsligi", src: "retell", tags: "avloniy tarbiya axloq jadid pedagogika",
    note: "Jadid ma’rifatparvari Avloniyning axloq darsligi. Tanishuv nusxasida muallif va kitobning asosiy g‘oyalari haqida so‘z boradi.",
    pages: [
      "## Muallif haqida\n\nAbdulla Avloniy (1878–1934) — Toshkentda tug‘ilgan ma’rifatparvar shoir, pedagog, dramaturg va jamoat arbobi. U jadidchilik harakatining faol vakili sifatida yangi usuldagi maktablarni ochgan va ular uchun darsliklar yozgan.\n\n«Turkiy guliston yoxud axloq» 1913-yilda nashr etilgan. Kitob yuqori sinf o‘quvchilari uchun axloq darsligi sifatida yaratilgan.",
      "## Tarbiya haqida\n\nAvloniy tarbiyani jamiyat taraqqiyotining asosi deb biladi. Uning mashhur so‘zlari:\n\n«Tarbiya biz uchun yo hayot — yo mamot, yo najot — yo halokat, yo saodat — yo falokat masalasidir.»\n\nKitobda badan, fikr va axloq tarbiyasi haqida so‘z yuritiladi. Muallif xulqlarni «yaxshi» va «yomon» guruhlarga ajratadi: ilm, sabr, saxovat, vatanni sevish kabi fazilatlar ulug‘lanadi; jaholat, hasad, xasislik, yalqovlik kabi illatlar qoralanadi.",
    ],
  },
  {
    id: "oqish", sec: "pedagog", title: "Samarali o‘qish va xotira", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#c05621",
    genre: "O‘quv qo‘llanma", src: "course", tags: "xotira o'qish usullari pomidoro takrorlash psixologiya",
    note: "Unutish egri chizig‘i, oraliqli takrorlash, SQ3R va «Pomidoro» usullari — talabalar uchun amaliy maslahatlar.",
    pages: [
      "## Unutish egri chizig‘i\n\nNemis psixologi Hermann Ebbingauz 1885-yilda xotira ustida tajribalar o‘tkazib, yangi o‘rganilgan ma’lumot dastlabki soatlar va kunlarda eng tez unutilishini aniqladi.\n\nBundan muhim xulosa kelib chiqadi: materialni bir marta uzoq o‘qigandan ko‘ra, ma’lum oraliqlarda bir necha bor takrorlash samaraliroq. Bu usul «oraliqli takrorlash» deb ataladi.\n\nTavsiya etiladigan jadval: o‘rgangan kuni, ertasi kuni, 3 kundan keyin, bir haftadan keyin va bir oydan keyin takrorlang.",
      "## SQ3R va «Pomidoro» usullari\n\nSQ3R — darslikni o‘qishning besh bosqichi:\nSurvey — ko‘zdan kechirish;\nQuestion — savol qo‘yish;\nRead — diqqat bilan o‘qish;\nRecite — o‘z so‘zlaringiz bilan aytib berish;\nReview — takrorlash.\n\n«Pomidoro» usuli: 25 daqiqa chalg‘imasdan ishlang, so‘ng 5 daqiqa dam oling. To‘rt marta takrorlangach, 15–30 daqiqalik uzoqroq tanaffus qiling.\n\nEng kuchli usul — faol eslash: kitobni yopib, o‘rganganingizni xotiradan tiklashga harakat qiling.",
    ],
  },

  // --- Tabiiy fanlar va tibbiyot -------------------------------------------------
  {
    id: "ibnsino", sec: "tabiiy", title: "Tib qonunlari", author: "Abu Ali ibn Sino", year: "XI asr", lang: "uz", copies: 3, color: "#7b1e1e",
    genre: "Tibbiy qomus", src: "retell", tags: "ibn sino tibbiyot qonun buxoro afshona",
    note: "Buxorolik buyuk olimning besh kitobdan iborat tibbiy qomusi. Tanishuv nusxasida muallif, asar tuzilishi va sog‘lom turmush maslahatlari bayon qilingan.",
    pages: [
      "## Buxorolik buyuk tabib\n\nAbu Ali ibn Sino 980-yilda Buxoro yaqinidagi Afshona qishlog‘ida tug‘ilgan. Yoshligidanoq ilmga chanqoq bo‘lgan Ibn Sino juda erta mohir tabib sifatida tanildi.\n\nU Somoniylar amirini davolagani uchun saroy kutubxonasidan foydalanish imkoniyatini oldi va bu bilim xazinasidan unumli foydalandi. Olim 1037-yilda Hamadonda vafot etgan.\n\nIbn Sino tibbiyot, falsafa, mantiq, astronomiya, musiqa va boshqa sohalarda yuzlab asarlar yozgan.",
      "## «Tib qonunlari» tuzilishi\n\n«Al-Qonun fit-tibb» besh kitobdan iborat:\n1. Tibbiyotning umumiy nazariyasi — inson tanasi, kasallik sabablari, sog‘liqni saqlash.\n2. Oddiy dorilar — o‘simlik, hayvon va ma’dan dorilarining xossalari.\n3. Boshdan oyoqqacha a’zolar kasalliklari.\n4. Butun tanaga tarqaladigan kasalliklar, isitmalar, jarohatlar.\n5. Murakkab dorilar tayyorlash.\n\nAsar lotin tiliga tarjima qilinib, Yevropa universitetlarida bir necha asr davomida asosiy tibbiyot darsligi bo‘lib xizmat qilgan.",
      "## Sog‘lom turmush maslahatlari\n\nIbn Sino kasallikni davolashdan ko‘ra uning oldini olishni muhimroq deb bilgan. U sog‘liqni saqlashning asosiy omillari sifatida quyidagilarni ko‘rsatadi:\n\n• me’yorida va vaqtida ovqatlanish;\n• muntazam jismoniy mashq;\n• yetarli uyqu va dam olish;\n• toza havo va toza suv;\n• ruhiy osoyishtalik.\n\nBu maslahatlar ming yil o‘tib ham zamonaviy tibbiyot tavsiyalariga mos kelishi hayratlanarli.",
    ],
  },
  {
    id: "hujayra", sec: "tabiiy", title: "Umumiy biologiya: hujayra", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 2, color: "#2f6b3a",
    genre: "O‘quv qo‘llanma", src: "course", tags: "biologiya hujayra organoid dnk",
    note: "Hujayra nazariyasining tarixi va eukariot hujayraning tuzilishi.",
    pages: [
      "## Hujayra nazariyasi\n\nBarcha tirik organizmlar hujayralardan tuzilgan. Hujayrani ilk bor 1665-yilda ingliz olimi Robert Guk mikroskop orqali po‘kak kesmasida kuzatgan va shu nomni bergan.\n\n1838–1839-yillarda M. Shleyden va T. Shvann hujayra nazariyasini yaratdi: o‘simlik va hayvonlar hujayralardan tashkil topgan.\n\n1855-yilda R. Virxov «Har bir hujayra hujayradan» degan xulosani qo‘shdi.",
      "## Hujayra tuzilishi\n\nEukariot hujayraning asosiy qismlari:\n• hujayra membranasi — moddalar almashinuvini boshqaradi;\n• sitoplazma — ichki muhit;\n• yadro — irsiy axborot (DNK) saqlanadi;\n• mitoxondriyalar — energiya (ATF) ishlab chiqaradi;\n• ribosomalar — oqsil sintezi;\n• endoplazmatik to‘r va Golji apparati — moddalarni tashish va qayta ishlash.\n\nO‘simlik hujayrasida qo‘shimcha ravishda sellyulozali hujayra devori, xloroplastlar va katta vakuola bo‘ladi.",
    ],
  },
  {
    id: "davriy", sec: "tabiiy", title: "Kimyo: davriy qonun", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 2, color: "#4b4f9c",
    genre: "O‘quv qo‘llanma", src: "course", tags: "kimyo mendeleyev davriy jadval element",
    note: "Mendeleyevning davriy qonuni va zamonaviy davriy jadval tuzilishi.",
    pages: [
      "## Mendeleyev kashfiyoti\n\n1869-yilda Dmitriy Mendeleyev o‘sha paytda ma’lum bo‘lgan 63 ta kimyoviy elementni atom massasi va xossalariga qarab tartibladi. Natijada elementlar xossalari davriy ravishda takrorlanishi aniqlandi.\n\nMendeleyevning jasorati shundaki, u jadvalda hali kashf etilmagan elementlar uchun bo‘sh joy qoldirdi va ularning xossalarini oldindan aytdi. Masalan, «ekasilitsiy» deb atalgan element 1886-yilda topilib, germaniy deb nomlandi.",
      "## Zamonaviy jadval\n\nBugun davriy jadvalda 118 ta element bor. Elementlar atom massasi emas, yadro zaryadi — protonlar soni (tartib raqami) bo‘yicha joylashtiriladi.\n\nGorizontal qatorlar — davrlar (7 ta), vertikal ustunlar — guruhlar (18 ta). Bir guruhdagi elementlarning tashqi elektron qavati tuzilishi o‘xshash, shuning uchun kimyoviy xossalari ham yaqin.\n\nMashq: natriy (Na, 11) va kaliy (K, 19) nima uchun bir guruhda joylashgan? Ularning suv bilan reaksiyasi qanday o‘xshashlikka ega?",
    ],
  },

  // --- San’at va madaniyat -------------------------------------------------------
  {
    id: "obidalar", sec: "sanat", title: "Buxoro me’moriy obidalari", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 3, color: "#1b6f8a",
    genre: "O‘quv qo‘llanma", src: "course", tags: "buxoro me'morchilik minorai kalon somoniy ark labi hovuz",
    note: "Buxoroning mashhur me’moriy yodgorliklari: Ismoil Somoniy maqbarasi, Minorai Kalon, Poi Kalon ansambli va boshqalar.",
    pages: [
      "## Ming yillik shahar\n\nBuxoro — Markaziy Osiyoning eng qadimiy shaharlaridan biri. Uning tarixiy markazi 1993-yilda YUNESKO Butunjahon merosi ro‘yxatiga kiritilgan.\n\nIsmoil Somoniy maqbarasi (IX–X asrlar) — pishiq g‘ishtdan bunyod etilgan noyob obida. G‘ishtlarning turli usulda terilishi tufayli devorlar kun davomida yorug‘lik va soya o‘yiniga to‘ladi.\n\nMaqbara Somoniylar sulolasining oilaviy sag‘anasi bo‘lgan.",
      "## Poi Kalon va Minorai Kalon\n\nMinorai Kalon 1127-yilda qurilgan, balandligi qariyb 46 metr. Asrlar davomida u azon aytiladigan joy, karvonlar uchun mayoq va shaharning ramzi bo‘lib kelgan.\n\nMinora atrofida Poi Kalon ansambli shakllangan: Kalon jome’ masjidi va uning qarshisidagi Mir Arab madrasasi (XVI asr).\n\nShaharning boshqa mashhur obidalari: Ark qal’asi, Labi hovuz ansambli (XVII asr), to‘rt minorali Chor Minor (1807), Sitorai Mohi Xosa saroyi.",
    ],
  },
  {
    id: "shashmaqom", sec: "sanat", title: "Shashmaqom", author: ARM, year: "O‘quv qo‘llanma", lang: "uz", copies: 2, color: "#6d2e46",
    genre: "O‘quv qo‘llanma", src: "course", tags: "shashmaqom musiqa maqom buxoro yunesko",
    note: "Buxoroda shakllangan mumtoz musiqa turkumi: olti maqom, ularning tuzilishi va jahon merosidagi o‘rni.",
    pages: [
      "## Olti maqom\n\nShashmaqom — «olti maqom» — o‘zbek va tojik mumtoz musiqasining yirik turkumi. U asosan Buxoroda shakllangan va sayqal topgan.\n\nTurkum quyidagi maqomlardan iborat: Buzruk, Rost, Navo, Dugoh, Segoh va Iroq.\n\nHar bir maqom ikki katta bo‘limdan tashkil topadi: cholg‘u qismi — «mushkilot» va ashula qismi — «nasr». Maqom ashulalarida Navoiy, Hofiz, Jomiy, Fuzuliy kabi mumtoz shoirlarning g‘azallari kuylanadi.",
      "## Jahon merosi\n\nShashmaqom asrlar davomida og‘zaki yo‘l bilan, «ustoz-shogird» an’anasida avloddan avlodga o‘tib kelgan. XX asrda u notaga olinib, ilmiy jihatdan o‘rganildi.\n\n2003-yilda YUNESKO Shashmaqomni insoniyatning og‘zaki va nomoddiy madaniy merosi durdonasi deb e’lon qildi; keyinchalik u nomoddiy madaniy meros reprezentativ ro‘yxatiga kiritildi.\n\nBugun maqom san’ati konservatoriyalarda o‘qitiladi va xalqaro festivallarda ijro etiladi.",
    ],
  },
];

export const bookById = new Map(BOOKS.map((b) => [b.id, b]));
export const sectionById = new Map(SECTIONS.map((s) => [s.id, s]));
// Har bir kitobning inventar raqami (virtual kutubxona uchun)
BOOKS.forEach((b, i) => { b.inv = `ARM-${String(10240 + i * 37).padStart(6, "0")}`; });
