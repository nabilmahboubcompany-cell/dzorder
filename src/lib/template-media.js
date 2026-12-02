// صور أغلفة القوالب (Unsplash) وتصنيف كل قالب — تُستعمل في صفحة القوالب والرئيسية.
const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;

export const FALLBACK_COVER = photo("photo-1441986300917-64674bd600d8");

export const TEMPLATE_MEDIA = {
  atelier: { niche: "أزياء", cover: photo("photo-1441986300917-64674bd600d8") },
  mono: { niche: "عام", cover: photo("photo-1490481651871-ab68de25d43d") },
  nova: { niche: "تقنية", cover: photo("photo-1505740420928-5e560c06d30e") },
  bloom: { niche: "تجميل", cover: photo("photo-1596462502278-27bfdc403348") },
  souq: { niche: "غذائي", cover: photo("photo-1542838132-92c53300491e") },
  pop: { niche: "أطفال", cover: photo("photo-1517705008128-361805f42e86") },
  craft: { niche: "يدوي", cover: photo("photo-1452860606245-08befc0ff44b") },
  impact: { niche: "بيع سريع", cover: photo("photo-1586528116311-ad8dd3c8310d") },
  runway: { niche: "أزياء", cover: photo("photo-1483985988355-763728e1935b") },
  express: { niche: "بيع سريع", cover: photo("photo-1566576912321-d58ddd7a6088") },
  aura: { niche: "فخامة", cover: photo("photo-1541643600914-78b084683601") },
  pulse: { niche: "رياضة", cover: photo("photo-1517836357463-d25dfeac3438") },
  maison: { niche: "أثاث", cover: photo("photo-1555041469-a586c61ea9bc") },
  fresh: { niche: "طبيعي", cover: photo("photo-1556228720-195a672e8a03") },
  techline: { niche: "تقنية", cover: photo("photo-1511707171634-5f897ff02aa9") },
  horizon: { niche: "عام", cover: photo("photo-1441984904996-e0b6ba687e04") },
  meridian: { niche: "فخامة", cover: photo("photo-1523275335684-37898b6baf30") },
};

export const TEMPLATE_NICHES = [
  "الكل",
  "أزياء",
  "تجميل",
  "تقنية",
  "غذائي",
  "أطفال",
  "رياضة",
  "أثاث",
  "فخامة",
  "يدوي",
  "طبيعي",
  "بيع سريع",
  "عام",
];

export const mediaFor = (value) => TEMPLATE_MEDIA[value] || { niche: "عام", cover: FALLBACK_COVER };