// Örnek soru bankası (deneme sürümü). Gerçek sorular yönetim panelinden yüklenir.
// Her soru: q = soru, o = şıklar (3 ya da 4), a = doğru şıkkın sırası (0 = A).
module.exports = {
  3: {
    'Türkçe': [
      { q: 'Hangi kelime alfabetik sıralamada en öndedir?', o: ['kalem', 'defter', 'silgi'], a: 1 },
      { q: '"Sıcak" kelimesinin zıt anlamlısı hangisidir?', o: ['soğuk', 'ılık', 'güzel'], a: 0 },
      { q: 'Hangi cümlenin sonuna soru işareti konmalıdır?', o: ['Bugün hava çok güzel', 'Okula ne zaman gideceksin', 'Kitabımı masaya koydum'], a: 1 },
      { q: '"Okul" kelimesinin eş anlamlısı hangisidir?', o: ['öğretmen', 'sınıf', 'mektep'], a: 2 },
    ],
    'Matematik': [
      { q: '245 + 132 işleminin sonucu kaçtır?', o: ['367', '377', '387'], a: 1 },
      { q: '8 × 7 işleminin sonucu kaçtır?', o: ['56', '54', '63'], a: 0 },
      { q: 'Bir haftada kaç gün vardır?', o: ['5', '10', '7'], a: 2 },
      { q: '500 − 125 işleminin sonucu kaçtır?', o: ['385', '375', '425'], a: 1 },
    ],
    'Hayat Bilgisi': [
      { q: 'Yayalar karşıdan karşıya nereden geçmelidir?', o: ['Yaya geçidinden', 'Kavşağın ortasından', 'Park etmiş arabaların arasından'], a: 0 },
      { q: 'Acil bir durumda hangi numarayı ararız?', o: ['100', '112', '200'], a: 1 },
      { q: 'Dişlerimizi ne sıklıkla fırçalamalıyız?', o: ['Haftada bir', 'Ayda bir', 'Günde en az iki kez'], a: 2 },
      { q: 'Ülkemizin başkenti hangi şehirdir?', o: ['İstanbul', 'Ankara', 'İzmir'], a: 1 },
    ],
    'Fen Bilimleri': [
      { q: "Dünya'nın şekli hangisine benzer?", o: ['Top', 'Kutu', 'Tabak'], a: 0 },
      { q: 'Hangisi bir duyu organımızdır?', o: ['Mide', 'Kalp', 'Dil'], a: 2 },
      { q: 'Hangisi doğal bir ışık kaynağıdır?', o: ['El feneri', 'Güneş', 'Mum'], a: 1 },
      { q: 'Buz ısıtılınca neye dönüşür?', o: ['Suya', 'Taşa', 'Kuma'], a: 0 },
    ],
    'İngilizce': [
      { q: '"Merhaba" sözünün İngilizcesi hangisidir?', o: ['Goodbye', 'Hello', 'Thanks'], a: 1 },
      { q: '"Red" hangi renktir?', o: ['Kırmızı', 'Mavi', 'Sarı'], a: 0 },
      { q: '"Three" kaç demektir?', o: ['2', '4', '3'], a: 2 },
    ],
  },
  4: {
    'Türkçe': [
      { q: 'Hangi kelime çoğul eki almıştır?', o: ['kitaplar', 'kitapçı', 'kitaplık'], a: 0 },
      { q: '"Ali bahçede top oynadı." cümlesinde top oynayan kimdir?', o: ['Bahçe', 'Ali', 'Top'], a: 1 },
      { q: 'Hangisi özel isimdir?', o: ['şehir', 'nehir', 'Ankara'], a: 2 },
      { q: '"Kalın" kelimesinin zıt anlamlısı hangisidir?', o: ['ince', 'uzun', 'ağır'], a: 0 },
    ],
    'Matematik': [
      { q: '1.250 + 2.750 işleminin sonucu kaçtır?', o: ['3.900', '4.000', '4.100'], a: 1 },
      { q: '72 ÷ 8 işleminin sonucu kaçtır?', o: ['9', '8', '7'], a: 0 },
      { q: 'Bir saat kaç dakikadır?', o: ['30', '100', '60'], a: 2 },
      { q: 'Bir karenin kaç kenarı vardır?', o: ['3', '4', '5'], a: 1 },
    ],
    'Fen Bilimleri': [
      { q: 'Kemiklerimizin sağlıklı gelişmesi için hangisini tüketmeliyiz?', o: ['Süt', 'Gazlı içecek', 'Cips'], a: 0 },
      { q: 'Mıknatıs hangisini çeker?', o: ['Tahta kalem', 'Demir çivi', 'Plastik cetvel'], a: 1 },
      { q: "Dünya'nın en dış katmanına ne ad verilir?", o: ['Çekirdek', 'Manto', 'Yer kabuğu'], a: 2 },
      { q: 'Hangisi elektrikle çalışan bir araçtır?', o: ['Buzdolabı', 'Bisiklet', 'Makas'], a: 0 },
    ],
    'Sosyal Bilgiler': [
      { q: 'Cumhuriyet hangi yıl ilan edilmiştir?', o: ['1920', '1923', '1938'], a: 1 },
      { q: 'Bayrağımızda hangi renkler vardır?', o: ['Kırmızı ve beyaz', 'Mavi ve beyaz', 'Yeşil ve kırmızı'], a: 0 },
      { q: 'Hangisi her çocuğun sahip olduğu bir haktır?', o: ['Başkasının eşyasını almak', 'Sırayı bozmak', 'Eğitim almak'], a: 2 },
      { q: '23 Nisan hangi bayramdır?', o: ['Zafer Bayramı', 'Ulusal Egemenlik ve Çocuk Bayramı', 'Cumhuriyet Bayramı'], a: 1 },
    ],
    'İngilizce': [
      { q: '"Book" ne demektir?', o: ['Kalem', 'Kitap', 'Masa'], a: 1 },
      { q: '"Monday" hangi gündür?', o: ['Pazartesi', 'Salı', 'Pazar'], a: 0 },
      { q: '"Apple" ne demektir?', o: ['Muz', 'Armut', 'Elma'], a: 2 },
    ],
  },
  5: {
    'Türkçe': [
      { q: 'Hangi kelimenin yazımı doğrudur?', o: ['herkez', 'yalnız', 'yanlız', 'şöför'], a: 1 },
      { q: '"Kitap okumayı çok severim." cümlesinin yüklemi hangisidir?', o: ['Kitap', 'okumayı', 'çok', 'severim'], a: 3 },
      { q: '"İnce" kelimesinin zıt anlamlısı hangisidir?', o: ['uzun', 'dar', 'kalın', 'hafif'], a: 2 },
      { q: 'Hangisi hem "insanın ön kısmı" hem de bir sayı anlamına gelen sesteş kelimedir?', o: ['yüz', 'masa', 'kalem', 'ağaç'], a: 0 },
    ],
    'Matematik': [
      { q: '3/4 ile 1/4 kesirlerinin toplamı kaçtır?', o: ['4/8', '1', '2/4', '3/16'], a: 1 },
      { q: 'Kısa kenarı 4 cm, uzun kenarı 6 cm olan dikdörtgenin çevresi kaç cm\'dir?', o: ['10', '24', '20', '16'], a: 2 },
      { q: '12.345 sayısındaki 3 rakamının basamak değeri kaçtır?', o: ['3', '30', '300', '3.000'], a: 2 },
      { q: '0,5 hangi kesre eşittir?', o: ['1/5', '1/2', '5/1', '1/4'], a: 1 },
    ],
    'Fen Bilimleri': [
      { q: 'Ay hangi gök cisminin uydusudur?', o: ['Mars', 'Güneş', 'Dünya', 'Venüs'], a: 2 },
      { q: 'Ancak mikroskopla görülebilen canlılara ne ad verilir?', o: ['Mikroskobik canlılar', 'Bitkiler', 'Hayvanlar', 'Mantarlar'], a: 0 },
      { q: 'Kuvvetin birimi hangisidir?', o: ['Metre', 'Kilogram', 'Newton', 'Litre'], a: 2 },
      { q: 'Hangisi ışığı geçirmeyen (opak) bir maddedir?', o: ['Cam', 'Tahta', 'Su', 'Hava'], a: 1 },
    ],
    'Sosyal Bilgiler': [
      { q: "Türkiye'nin kaç ülkeyle kara sınırı vardır?", o: ['6', '7', '8', '9'], a: 2 },
      { q: 'Türkiye Büyük Millet Meclisi hangi şehirdedir?', o: ['Ankara', 'İstanbul', 'İzmir', 'Bursa'], a: 0 },
      { q: 'Fiziki haritalarda mavi renk genellikle neyi gösterir?', o: ['Dağları', 'Ovaları', 'Deniz ve gölleri', 'Çölleri'], a: 2 },
      { q: 'Hangisi okulda bir sorumluluğumuzdur?', o: ['Sırayı bozmak', 'Çöpü yere atmak', 'Arkadaşının eşyasını izinsiz almak', 'Okul eşyalarını korumak'], a: 3 },
    ],
    'İngilizce': [
      { q: '"How are you?" sorusuna uygun cevap hangisidir?', o: ['My name is Ali.', "I'm fine, thank you.", "I'm ten.", 'Goodbye.'], a: 1 },
      { q: '"Hospital" ne demektir?', o: ['Okul', 'Hastane', 'Park', 'Market'], a: 1 },
      { q: '"Twelve" kaç demektir?', o: ['11', '20', '12', '2'], a: 2 },
    ],
  },
};
