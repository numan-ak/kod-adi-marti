# Kod Adı Martı

İstanbul'da geçen, tarayıcıda çalışan 3B ajan oyunu. Teşkilatı satan usta ajan Jonathan'a karşı tek başına bir martı. Üç bölüm, on görev, altı boss, oynanabilen beş anı, sekiz saklı mektup, Nuri'nin yükseltme tezgâhı, açılışta seçilen üç zorluk seviyesi (Hikâye'de tam nişan yardımı, Normal ve Zor'da silah menzili), görev başına üç simitlik ustalık puanı, oyun bitince açılan boss yarışı ve silahsız bir son uçuş.

**[▶ Tarayıcıda oyna](https://numanak.com/kod-adi-marti/)** · [Tanıtım videosu](https://numanak.com/kod-adi-marti/tanitim.mp4) · [English](https://numanak.com/kod-adi-marti/en/)

[![Kod Adı Martı: güneş gözlüklü bir martı, iskelede bir babanın üstünde](og.jpg)](https://numanak.com/kod-adi-marti/)

> A 3D spy game set in Istanbul that runs in the browser. You are a gull, the Agency's last agent, hunting the master spy who sold it. Three chapters, ten missions, six bosses. Turkish voices, English subtitles.

## Çalıştırma

* `index.html` varlıkları `assets` ve `ses` klasörlerinden indirir, bir sunucu ister: `npx serve` ya da `python3 -m http.server`. Telefonda açılış yaklaşık 6 MB, bilgisayarda 10 MB; müzik ve konuşmalar oynarken iner.
* Çift tıklayınca açılan tek dosya için `npm run tek`, çıktı `tek/index.html`.
* GitHub Pages: depo olduğu gibi yayınlanır, Settings, Pages bölümünden yayını aç.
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

Duraklatma menüsünde fotoğraf modu var: kamerayı çevir, kareyi kaydet. Oyun kolu da desteklenir. Telefonda oyun kendiliğinden yatay açılır; tarayıcı yönü kilitleyemiyorsa (iPhone) sayfa kendini çevirir. iPhone'da tam ekran için Paylaş, Ana Ekrana Ekle.

## Geliştirme

* `npm install`, `npm run build`. Kaynağı değiştirince `index.html` yeniden üretilmeli. Kaynak `src`, varlıklar `assets` klasöründe.
* `src/hikaye.js`: görevler, diyaloglar, hava. Yeni görev eklemek için burası yeterli.
* `src/ajan.js`: can, silahlar, görev akışı. `src/dusman.js`: düşmanlar ve patronlar. `src/dunya.js`: siperler, mermi ışınları, bölüm alanları.
* `src/yukle.js`: varlıkların indirilmesi. `assets/tex/k` telefonlar için küçültülmüş dokular.
* `src/sade.js`: uzaktaki modellerin sade halleri ve zayıf cihazlar için hafif ışık hesabı.
* `src/his.js`: seri, karşılama, kapıp fırlatma, mermi izleri, parçalanan sandıklar, tezgâh fiyatları, zorluk çarpanları.
* `src/boss.js`: Karga Kraliçe, Tekir Paşa, Demir Kanat, Poyraz. `src/ani.js`: oynanan anılar ve son uçuş. `src/sahne.js`: kapanış sahnesi. `src/jenerik.js`: jenerik. `src/ekran.js`: telefonda yatay ekran. `src/player.js`: uçuş, yürüyüş, kamera, nişan yardımı.
* `ses/`: ses kayıtları ve müzik. `ses/beste.py` müzikleri notadan üretir, `ses/elevenlabs.mjs` kendi ElevenLabs anahtarınla konuşmaları seslendirir (replikler `ses/replikler.json`).
* `blender` klasöründeki betikler meydanı, insanları ve kediyi üretir.

## Kaynaklar

* Three.js (MIT), meshoptimizer (MIT), Sofia Sans (SIL OFL).
* İnsanlar MakeHuman projesinin CC0 lisanslı taban modeli, iskeleti ve yürüyüş kaydı üzerine kuruldu. Kıyafetler Blender kumaş simülasyonuyla giydirildi.
* Ses efektleri CC0: [Kenney](https://kenney.nl), [OpenGameArt](https://opengameart.org) katkıcıları, `game-sound-effects` paketi üzerinden.
* Konuşmalar [elevenlabs.io](https://elevenlabs.io) ile üretildi (bir bölümü ücretsiz planla, ticari kullanım dışı). İki dilde de ses Türkçedir. `ses/konusma` MIT lisansına dâhil değildir.
* Müzik bu oyun için yazıldı, FluidR3 GM (MIT) çalgılarıyla seslendirildi.
* Dükkân adları uydurmadır.

Her varlığın kaynağı ve lisansı: [ASSETS.md](ASSETS.md).

## Yazar

**Numan AK** · [numanak.com](https://numanak.com) · [GitHub](https://github.com/numan-ak) · [LinkedIn](https://www.linkedin.com/in/numan-ak) · [hello@numanak.com](mailto:hello@numanak.com)

## Lisans

Kod [MIT](LICENSE). `ses/konusma` içindeki konuşmalar MIT lisansına dâhil değildir; ayrıntı [ASSETS.md](ASSETS.md).
