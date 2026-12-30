const SORU_SAYISI = 10;
const SORU_SURESI = 20;
const API = "https://opentdb.com/api.php?type=multiple&encode=url3986&amount=" + SORU_SAYISI;

const el = (id) => document.getElementById(id);

// Oyunun o anki durumu
let sorular = [];
let sira = 0;
let puan = 0;
let kalan = 0;
let zamanlayici = null;
let oyuncu = "";

function ekranGoster(ad) {
  ["baslangic", "oyun", "bitis"].forEach((id) => {
    el(id).hidden = id !== ad;
  });
}

// Diziyi rastgele karıştırır (Fisher-Yates)
function karistir(dizi) {
  for (let i = dizi.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [dizi[i], dizi[j]] = [dizi[j], dizi[i]];
  }
  return dizi;
}

// API'den soruları çeker
async function sorulariGetir() {
  const yanit = await fetch(API);
  if (!yanit.ok) throw new Error("Servis hatası: " + yanit.status);
  const veri = await yanit.json();
  if (veri.response_code !== 0) throw new Error("Soru alınamadı");

  return veri.results.map((s) => {
    const dogru = decodeURIComponent(s.correct_answer);
    const yanlislar = s.incorrect_answers.map((c) => decodeURIComponent(c));
    return {
      metin: decodeURIComponent(s.question),
      dogru: dogru,
      secenekler: karistir([dogru, ...yanlislar])
    };
  });
}

function soruGoster() {
  const soru = sorular[sira];
  el("sira").textContent = "Soru " + (sira + 1) + "/" + sorular.length;
  el("puan").textContent = "Puan: " + puan;
  el("soru").textContent = soru.metin;
  el("sonraki").hidden = true;
  el("secenekler").innerHTML = "";

  soru.secenekler.forEach((metin) => {
    const buton = document.createElement("button");
    buton.type = "button";
    buton.textContent = metin;
    buton.addEventListener("click", () => cevapla(buton));
    el("secenekler").append(buton);
  });

  sureBaslat();
}

function sureBaslat() {
  clearInterval(zamanlayici);
  const bitisZamani = Date.now() + SORU_SURESI * 1000;
  kalan = SORU_SURESI;
  el("sure").textContent = kalan + " sn";

  zamanlayici = setInterval(() => {
    kalan = Math.max(0, Math.ceil((bitisZamani - Date.now()) / 1000));
    el("sure").textContent = kalan + " sn";
    if (kalan === 0) cevapla(null);
  }, 250);
}

// secilen null ise süre dolmuştur
function cevapla(secilen) {
  clearInterval(zamanlayici);
  const dogru = sorular[sira].dogru;

  el("secenekler").querySelectorAll("button").forEach((buton) => {
    buton.disabled = true;
    if (buton.textContent === dogru) buton.classList.add("dogru");
  });

  if (secilen) {
    if (secilen.textContent === dogru) {
      puan += 10 + kalan; // hızlı cevaba ek puan
    } else {
      secilen.classList.add("yanlis");
    }
  }

  el("puan").textContent = "Puan: " + puan;
  el("sonraki").textContent = sira === sorular.length - 1 ? "Sonucu gör" : "Sonraki";
  el("sonraki").hidden = false;
}

function skorlariOku() {
  try {
    return JSON.parse(localStorage.getItem("skorlar")) || [];
  } catch (e) {
    return [];
  }
}

let skorlar = skorlariOku();

function skorlariCiz() {
  el("skorlar").innerHTML = "";
  skorlar.forEach((s) => {
    const li = document.createElement("li");
    li.textContent = s.isim + ": " + s.puan;
    el("skorlar").append(li);
  });
}

function bitir() {
  skorlar.push({ isim: oyuncu, puan: puan });
  skorlar.sort((a, b) => b.puan - a.puan);
  skorlar = skorlar.slice(0, 5); // en iyi 5 skor
  try {
    localStorage.setItem("skorlar", JSON.stringify(skorlar));
  } catch (e) {
    // Depolama kapalıysa skorlar yalnızca sayfa açıkken kalır
  }
  skorlariCiz();
  el("sonuc").textContent = oyuncu + ", puanın: " + puan;
  ekranGoster("bitis");
}

el("form").addEventListener("submit", async (olay) => {
  olay.preventDefault();
  oyuncu = el("isim").value.trim();
  if (!oyuncu) return;

  el("basla").disabled = true;
  el("mesaj").textContent = "Sorular yükleniyor...";

  try {
    sorular = await sorulariGetir();
    sira = 0;
    puan = 0;
    el("mesaj").textContent = "";
    ekranGoster("oyun");
    soruGoster();
  } catch (hata) {
    console.error(hata);
    el("mesaj").textContent = "Sorular alınamadı. 5 saniye bekleyip tekrar dene.";
  } finally {
    el("basla").disabled = false;
  }
});

el("sonraki").addEventListener("click", () => {
  sira++;
  if (sira < sorular.length) soruGoster();
  else bitir();
});

el("tekrar").addEventListener("click", () => ekranGoster("baslangic"));

skorlariCiz();
