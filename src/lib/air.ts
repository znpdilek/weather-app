export interface Level {
  label: string;
  advice: string;
}

function pick(value: number, levels: Array<[number, string, string]>): Level {
  const [, label, advice] = levels.find(([limit]) => value <= limit) ?? levels[levels.length - 1];
  return { label, advice };
}

/** Avrupa Hava Kalitesi İndeksi sınıfları. */
export function airQualityLevel(index: number): Level {
  return pick(index, [
    [20, "İyi", "Açık hava etkinlikleri için uygun."],
    [40, "Makul", "Çoğu kişi için uygun."],
    [60, "Orta", "Hassassan uzun süreli eforu azalt."],
    [80, "Kötü", "Dışarıda yoğun eforu azalt."],
    [100, "Çok kötü", "Dışarıda geçen süreyi kısalt."],
    [Infinity, "Aşırı kötü", "Mümkünse dışarı çıkma."]
  ]);
}

/** Dünya Sağlık Örgütü UV sınıfları; değer önce tam sayıya yuvarlanır. */
export function uvLevel(uv: number): Level {
  return pick(Math.round(uv), [
    [2, "Düşük", "Korunma gerekmez."],
    [5, "Orta", "Öğle saatlerinde gölge ve güneş kremi iyi olur."],
    [7, "Yüksek", "Güneş kremi, şapka ve gölge gerekir."],
    [10, "Çok yüksek", "Öğle saatlerinde güneşten kaçın."],
    [Infinity, "Aşırı", "Öğle saatlerinde dışarı çıkma."]
  ]);
}
