# İlyasTV-Web

Kişisel çoklu M3U kaynak oynatıcısı.

Kaynaklarım bölümünden M3U/M3U Plus bağlantıları eklenir, düzenlenir, seçilir ve silinir. Kaynaklar, favoriler ve izleme geçmişi bu tarayıcıda saklanır. Uygulama kodunda veya sabit sunucu ayarında bir IPTV listesi bulunmaz.

Sunucu yalnızca SOURCE_ENCRYPTION_KEY çalışma zamanı sırrını kullanır. Kaynak bağlantısı etkinleştirme sırasında JSON POST ile alınır; katalog ve yayın isteklerinde şifrelenmiş süreli oturum kullanılır.

Derleme: node scripts/build.mjs
Kontrol: node scripts/validate-artifact.mjs
Kaynak testleri: node scripts/test-sources.mjs

Canlı TV, film, dizi ve sezon/bölüm seçimi; arama; kategori; sıralama; favoriler; kaynak başına son izlenenler ve izleme konumu; HLS/MPEG-TS; tam ekran ve resim içinde resim.

## Kaynak türleri
- M3U / M3U Plus bağlantısı: mevcut kayıtlarla uyumludur.
- M3U dosyası: `.m3u` / `.m3u8`; yapay dosya boyutu sınırı yoktur. Dosya IndexedDB içinde tutulur ve ayrı bir Web Worker içinde parça parça okunur. Kullanılabilir kapasite cihazın tarayıcı depolamasına bağlıdır.
- Xtream: sunucu adresi (port ve alt dizin desteklenir), kullanıcı adı ve parola. Tam hesap bağlantısı yapıştırıldığında alanlar otomatik doldurulur. Sağlayıcının `get.php` M3U Plus uç noktasını kullanır.

Dosya listeleri ve katalog tarayıcıda işlenir. Sunucuya yalnızca görüntülenecek sayfanın yayın/görsel adresleri gönderilir; oynatma ve logolar kısa süreli, şifreli medya biletleriyle aktarılır. Xtream bilgileri mevcut M3U kayıtları gibi bu tarayıcının yerel depolamasında saklanır; genel site koduna veya kaynak deposuna yazılmaz. Tarayıcı depolaması dolduğunda form açık hata gösterir.

Kontroller: `node scripts/test-sources.mjs`, `node scripts/test-imports.mjs` ve `node scripts/test-large-playlists.mjs`. Büyük liste testi 110.000 kayıtla parça parça okuma, sayfalama, arama ve UTF-8 sınırlarını doğrular.

## Otomatik açılış ve kategoriler

Kaynaklarım bölümünde M3U Plus adresini bir kez kaydedip seçin. Aynı tarayıcı profilinde ve aynı site adresinde son seçilen kaynak açılışta otomatik yüklenir. Adres tarayıcıda saklanır. Paylaşılan cihazlarda hesap bilgilerini kaydetmeyin.

Kategori araması seçili sekmedeki grupları süzer. Örneğin Filmler sekmesinde film gruplarını görebilirsiniz. Grup adı için önce group-title, ardından group ve #EXTGRP kullanılır. Aynı yayın farklı gruplarda görünür. Aynı adres, ad ve grup üçlüsünün tekrarları tek kayıt sayılır.

Kategori testi için node scripts/test-categories.mjs çalıştırın. .openai/hosting.json yoksa derleme yalnızca worker dosyasını hazırlar ve doğrulama yalnızca bu dosyayı denetler.
