# Kod Adı Martı

İstanbul'da geçen, tarayıcıda çalışan 3B ajan oyunu. Teşkilatı satan usta ajan Jonathan'a karşı tek başına bir martı. Üç bölüm, on görev, altı boss, oynanabilen beş anı, sekiz saklı mektup, Nuri'nin yükseltme tezgâhı, üç zorluk seviyesi ve silahsız bir son uçuş.

**[▶ Tarayıcıda oyna](https://numan-ak.github.io/kod-adi-marti/)**

![Oyundan bir kare](og.jpg)

## Çalıştırma

* `index.html` tek başına yeter, çift tıklayınca açılır. Sunucu gerekmez.
* GitHub Pages: dosyayı deponun köküne koy, Settings, Pages bölümünden yayını aç.
* Siteye gömmek için: `<iframe src="kod-adi-marti/index.html" allow="fullscreen; gamepad; autoplay; pointer-lock" style="width:100%;height:80vh;border:0"></iframe>`. `sandbox` kullanıyorsan `allow-scripts allow-same-origin allow-pointer-lock` ekle. Fare kilidi yoksa oyun imlecin olduğu yere ateş eder.

## Kontroller

| Bilgisayar | Telefon | İş |
| --- | --- | --- |
| Fare | Sağda sürükle | Bak, nişan al |
| W A S D | Sol çubuk | Uç ya da yürü, bırakınca havada asılı kal |
| Boşluk | Ok düğmesi | Yüksel, yerden havalan. Mermi gelirken basarsan geri çevirir |
| Shift | Çift ok | Basılı tut: hızlan, çarp. Kısa bas: takla, o an mermi işlemez |
| F | | Gaga. Gizli görevde arkadan tek vuruş |
| E | Turuncu düğme | Tek akıllı tuş: kon, siper al, simit kap, havada sersem martıyı kapıp fırlat |
| Sol tuş | Kırmızı düğme | Ateş, dibindeyse gaga |
| Tekerlek | Silah adına dokun | Silah değiştir |
| Sağ tuş | | Yakınlaş |

Oyun kolu da desteklenir. Telefonda oyun kendiliğinden yatay açılır; tarayıcı yönü kilitleyemiyorsa (iPhone) sayfa kendini çevirir. iPhone'da tam ekran için Paylaş, Ana Ekrana Ekle.

## Geliştirme

* `npm install`, `npm run build`. Kaynak `src`, varlıklar `assets` klasöründe.
* `src/hikaye.js`: görevler, diyaloglar, hava. Yeni görev eklemek için burası yeterli.
* `src/ajan.js`: can, silahlar, görev akışı. `src/dusman.js`: düşmanlar ve patronlar. `src/dunya.js`: siperler, mermi ışınları, bölüm alanları.
* `src/his.js`: seri, karşılama, kapıp fırlatma, mermi izleri, parçalanan sandıklar, tezgâh fiyatları, zorluk çarpanları.
* `src/boss.js`: Karga Kraliçe, Tekir Paşa, Demir Kanat, Poyraz. `src/ani.js`: oynanan anılar ve son uçuş. `src/sahne.js`: kapanış sahnesi. `src/ekran.js`: telefonda yatay ekran. `src/player.js`: uçuş, yürüyüş, kamera, nişan yardımı.
* `ses/`: ses kayıtları ve müzik. `ses/beste.py` müzikleri notadan üretir, `ses/elevenlabs.mjs` kendi ElevenLabs anahtarınla konuşmaları seslendirir (replikler `ses/replikler.json`).
* `blender` klasöründeki betikler meydanı, insanları ve kediyi üretir.

## Kaynaklar

* Three.js (MIT), Sofia Sans (SIL OFL).
* İnsanlar MakeHuman projesinin CC0 lisanslı taban modeli, iskeleti ve yürüyüş kaydı üzerine kuruldu. Kıyafetler Blender kumaş simülasyonuyla giydirildi.
* Ses efektleri CC0: [Kenney](https://kenney.nl), [OpenGameArt](https://opengameart.org) katkıcıları, `game-sound-effects` paketi üzerinden.
* Konuşmalar [elevenlabs.io](https://elevenlabs.io) ile üretildi (ücretsiz plan, ticari kullanım dışı). `ses/konusma` MIT lisansına dâhil değildir.
* Müzik bu oyun için yazıldı, FluidR3 GM (MIT) çalgılarıyla seslendirildi.
* Dükkân adları uydurmadır. Kod MIT lisanslıdır.
