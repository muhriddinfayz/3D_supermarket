# HAVAS 3D

Havas supermarketlari uchun mustaqil virtual xarid konsepti (o‘zbek, rus va ingliz tillarida). Ko‘chadan kirasiz, aravacha olasiz, javonlardan mahsulot tanlaysiz va kassada mahsulotlar lentada skanerlanadi. Do‘kon, mashinalar va qadoqlar Three.js yordamida kod bilan yaratilgan. Xaridorlar, kassirlar va qo‘riqchi uchun three.js namunalaridagi bepul .glb modellar (Michelle, Ready Player Me erkak avatari, Soldier; yurish animatsiyasi Xbot'dan) ishlatiladi; ular yuklanmasa, kod bilan yaratilgan odamlar chiqadi.

## Imkoniyatlar

- **WebGPU** (`three/webgpu`). Brauzerda WebGPU bo‘lmasa, avtomatik WebGL 2 ga o‘tadi, shuning uchun eski brauzer va telefonlarda ham ochiladi.
- Ko‘cha, harakatlanayotgan mashinalar, binolar, avtomatik eshiklar.
- Do‘konga kirib xarid qiladigan, kassada navbat turib chiqib ketadigan xaridorlar va kassirlar.
- 11 bo‘lim, 82 mahsulot, javonlarda narx yorliqlari.
- Aravacha (T): olib yurish, qoldirish, savatdagi mahsulotlar aravachada ko‘rinadi.
- Kassa: mahsulotlar lentada skanerlanadi, so‘ng karta, naqd yoki QR tanlanadi va demo chek chiqadi. Hech qanday to‘lov ma’lumoti so‘ralmaydi.
- Bo‘g‘imli odam modellari: yuz, soch turmaklari, ko‘zoynak, do‘ppi, ro‘mol, atlas ko‘ylak, kiyim matosi. Yurish animatsiyasi tizza va tirsakni ham bukadi.
- Kun vaqti: kunduzi, shom, kechqurun yoki avto (qurilma soatiga qarab). N tugmasi yoki yuqoridagi quyosh/oy tugmasi bilan almashtiriladi. Kechasi derazalarda va ko‘cha chiroqlarida yorug‘lik yonadi, mashinalar faralari yo‘lni yoritadi.
- Jonli mini-xarita, yugurish (Shift), telefon uchun joystik.
- Sozlamalar: til, kun vaqti, rasm sifati (past, o‘rta, yuqori), tovush.

## Ishga tushirish

Node.js 22.12+ yoki 24 va npm kerak.

```bash
npm ci
npm run dev
```

Vite terminalda ko‘rsatgan manzilni brauzerda oching. Odatda bu `http://127.0.0.1:5173/`.

## Boshqaruv

| Amal | Kompyuter | Telefon |
| --- | --- | --- |
| Yurish | WASD yoki strelkalar, Shift bilan yugurish | Chapdagi joystik (oxirigacha surilsa, yugurish) |
| Qarash | Kursorni ekran chetiga surish (bosish shart emas) | Ekranni barmoq bilan surish |
| Mahsulotni ko‘rish | Nishonga olib E yoki ustiga bosish | Mahsulotga bosish |
| Aravacha | T | Aravacha tugmasi |
| Kassa | Kassaga yaqinlashib E | Kassaga bosish |
| Katalog va savat | F va B | Yuqoridagi tugmalar |
| Kun vaqti | N | Sozlamalar |

## Tuzilishi

- `src/world.js`: 3D sahna (do‘kon, ko‘cha, mashinalar, aravacha, kassa animatsiyasi, kun vaqti).
- `src/people.js`: kod bilan yaratilgan odam modellari va animatsiyasi.
- `src/models.js`: .glb modellarni yuklash, Xbot animatsiyasini Michelle skeletiga ko‘chirish, kiyim ranglarini almashtirish.
- `public/models/`: Michelle.glb, Man.glb (readyplayer.me.glb), Xbot.glb, Soldier.glb (three.js repozitoriyasidan).
- `src/main.js`: interfeys, savat, to‘lov oqimi, xarita, boshqaruv, tovushlar.
- `src/catalog.js`: bo‘limlar va mahsulotlar (nomlar 3 tilda). Narxlar namuna sifatida berilgan.
- `src/i18n.js`: interfeys matnlari.

## Tayyor yig‘ilma

```bash
npm run build
npm run preview
```

Statik yig‘ilma `dist/` papkasida yaratiladi.

G‘oya manbasi [Korzinka 3D](https://korzinka.visage.my/). Brend manbasi [Havas](https://havasfood.uz/). Bu rasmiy sayt emas.

## Mahsulot rasmlari

82 ta mahsulotdan 74 tasining haqiqiy rasmi bor, ular `public/products/` papkasida. Har bir mahsulot oynasida rasm manbasi, muallifi va litsenziyasi ko‘rsatiladi.

- **Open Food Facts** (45 ta, O‘zbekistonda sotiladigan qadoqlangan mahsulotlar): [world.openfoodfacts.org](https://world.openfoodfacts.org), litsenziya [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Shtrix-kodlar `src/catalog.js` dagi `PHOTOS` ro‘yxatida.
- **Wikimedia Commons** (29 ta: meva-sabzavot, non, qazi, quruq mevalar va boshqalar). Muallif va litsenziyalar `src/catalog.js` dagi `COMMONS` ro‘yxatida:

| Mahsulot | Muallif | Litsenziya |
|---|---|---|
| pomidor | [© 2005 User:FoeNyx](https://commons.wikimedia.org/wiki/File:Tomatoes_plain_and_sliced.jpg) | CC BY-SA 3.0 |
| piyoz | [Colin](https://commons.wikimedia.org/wiki/File:Onion_on_White.JPG) | CC BY-SA 3.0 |
| banan | [Augustus Binu : flickr](https://commons.wikimedia.org/wiki/File:Bananas_white_background_DS.jpg) | CC BY-SA 3.0 |
| limon | [Bordercolliez](https://commons.wikimedia.org/wiki/File:Lemon_with_white_background.jpg) | CC0 |
| non | [Shvann](https://commons.wikimedia.org/wiki/File:Uzbek_bread_(Nonvoy_non).jpg) | CC0 |
| bulochka | [Narek Avetisyan /Narek75/](https://commons.wikimedia.org/wiki/File:Homemade_Bun_(Boolki).jpg) | CC BY-SA 4.0 |
| somsa | [Kolforn (Kolforn)](https://commons.wikimedia.org/wiki/File:-2019-12-25_Stilton_Cheese_puff_pastry_pocket,_Sheringham.JPG) | CC BY-SA 4.0 |
| kruassan | [Missvain](https://commons.wikimedia.org/wiki/File:Chocolate_croissant_at_Baker_and_Cook_-_09-03-2020.jpg) | CC BY 4.0 |
| qora-non | [Glane23](https://commons.wikimedia.org/wiki/File:Dark_rye_bread.JPG) | CC BY-SA 3.0 |
| qazi | [User:Rudolph.A.furtado](https://commons.wikimedia.org/wiki/File:%27Horse_meat_sausages%27_in_Chorsu_Bazaar.jpg) | CC0 |
| holva | [A.Savin](https://commons.wikimedia.org/wiki/File:Halva_12-2015.jpg) | CC BY-SA 3.0 |
| asal | [Deerpeter](https://commons.wikimedia.org/wiki/File:Honey_jars.jpg) | CC BY-SA 4.0 |
| oq-guruch | [VinhNguyen.1257](https://commons.wikimedia.org/wiki/File:Uncooked_ST25_rice_on_bamboo_surface.jpg) | CC BY-SA 4.0 |
| shakar | [Tobias Erbsland](https://commons.wikimedia.org/wiki/File:Granulated_White_Sugar_with_Large_Crystals,_Light_Through_the_Crystals.jpg) | CC BY-SA 4.0 |
| mayonez | [—](https://commons.wikimedia.org/wiki/File:Mayonnaise_Jar_550x900.JPG) | Public domain |
| noxat | [Danielrosehill](https://commons.wikimedia.org/wiki/File:Dried_chickpeas_for_sale_-_market_in_Israel.jpg) | CC BY 4.0 |
| pista | [Amin](https://commons.wikimedia.org/wiki/File:Pistachio_nuts_from_Iran.jpg) | CC BY-SA 4.0 |
| yeryongoq | [Gogerr](https://commons.wikimedia.org/wiki/File:Dry_Roasted_Virginia_Peanuts.jpg) | CC BY-SA 4.0 |
| mayiz | [Paweł Kuźniar (Jojo_1, Jojo)](https://commons.wikimedia.org/wiki/File:Raisins_01.jpg) | CC BY-SA 3.0 |
| idish | [Kristian Ovaska](https://commons.wikimedia.org/wiki/File:FairyBottles.jpg) | CC BY-SA 2.5 |
| oyna | [Corn cheese](https://commons.wikimedia.org/wiki/File:Window_cleaner_and_an_empty_spray_bottle.jpg) | CC BY 4.0 |
| salfetka | [Alanthebox](https://commons.wikimedia.org/wiki/File:Napkins_-_isolated.png) | CC0 |
| sochiq | [Dorian Wallender from Lake Havasu City, Arizona, USA](https://commons.wikimedia.org/wiki/File:Dish_Towel_(5289516726).jpg) | CC BY-SA 2.0 |
| tish-pastasi | [Thomas Angermann](https://commons.wikimedia.org/wiki/File:Zendium_toothpaste_tubes.jpg) | CC BY-SA 2.0 |
| chayqash | [Nord794ub](https://commons.wikimedia.org/wiki/File:Mouthwash_PresiDent_White.jpg) | CC BY-SA 4.0 |
| qogoz | [Cmann999](https://commons.wikimedia.org/wiki/File:Toilet_paper_roll.jpg) | CC BY-SA 4.0 |
| kartoshka | [—](https://commons.wikimedia.org/wiki/File:Potato_and_cross_section.jpg) | GFDL 1.2 |
| apelsin | [—](https://commons.wikimedia.org/wiki/File:Ambersweet_oranges.jpg) | Public domain |
| bodring | [Jason Zhang](https://commons.wikimedia.org/wiki/File:Ryerson_Market_cucumbers_on_sale.jpg) | CC BY-SA 3.0 |

Rasmi yo‘q mahsulotlar (olma, pishloq, mol va qo‘y go‘shti, profiterol, folga, pol yuvish vositasi, tonik) kod bilan chizilgan qadoqda ko‘rsatiladi.
