/**
 * PSIKOBADEM DERGISI — KONFIGURASYON & VARSAYILAN ARŞİV
 *
 * Supabase bağlantısını aktif etmek için:
 * 1. https://supabase.com adresinde ücretsiz proje oluşturun.
 * 2. supabase/schema.sql dosyasını SQL Editor'de çalıştırın.
 * 3. Project Settings -> API bölümündeki URL ve anon key bilgilerini aşağıya yapıştırın.
 */

window.PSIKOBADEM_CONFIG = {
  // Supabase Proje Bilgileri (Yalnızca public/publishable anahtar kullanılır; secret key asla koda eklenmez)
  SUPABASE_URL: 'https://frbovbnbvveawrgrtjan.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_ToW5PJ-I3PRw281P9UQBGg_SeqursQh',

  // Aktif okunma sayacı eşiği (saniye)
  READ_THRESHOLD_SECONDS: 30,

  // Klasör renk paleti (Yeni sayılar eklendikçe otomatik döngüyle kullanılır)
  FOLDER_PALETTE: [
    ['#844131', '#733729'],
    ['#a24835', '#8f3e2e'],
    ['#bd604b', '#aa5440'],
    ['#b97047', '#a7623d'],
    ['#8e4737', '#7c3c2e'],
    ['#91604e', '#7f5342'],
    ['#9e4d38', '#873e2c'],
    ['#ad563b', '#96452d'],
    ['#8b4634', '#763727'],
    ['#a95337', '#96482f']
  ],

  // Varsayılan 10 Sayı (Supabase bağlantısı yokken veya çevrimdışıyken yedek liste)
  DEFAULT_ISSUES: [
    {
      id: 1,
      slug: '1',
      sort_order: 1,
      number_label: '1.',
      badge_text: '1. SAYI',
      title: '1. Sayı',
      theme: 'Tema: Pozitif Psikoloji',
      full_title: 'Psikobadem Dergisi — Sayı 1: Pozitif Psikoloji',
      issue_type: 'iframe',
      url: 'https://online.fliphtml5.com/indxoa/kpma/#p=1',
      original_url: 'https://online.fliphtml5.com/indxoa/kpma/#p=1',
      cover_url: 'assets/covers/cover_1.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: false,
      is_active: true
    },
    {
      id: 2,
      slug: '2',
      sort_order: 2,
      number_label: '2.',
      badge_text: '2. SAYI',
      title: '2. Sayı',
      theme: 'Tema: Bağlanma ve İlişkiler',
      full_title: 'Psikobadem Dergisi — Sayı 2: Bağlanma ve İlişkiler',
      issue_type: 'iframe',
      url: 'https://heyzine.com/flip-book/665e799a69.html',
      original_url: 'https://heyzine.com/flip-book/665e799a69.html',
      cover_url: 'assets/covers/cover_2.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: false,
      is_active: true
    },
    {
      id: 3,
      slug: '3',
      sort_order: 3,
      number_label: '3.',
      badge_text: '3. SAYI',
      title: '3. Sayı',
      theme: 'Tema: Yas Psikolojisi (Yas, Kayıp ve Anlam)',
      full_title: 'Psikobadem Dergisi — Sayı 3: Yas Psikolojisi',
      issue_type: 'iframe',
      url: 'https://heyzine.com/flip-book/6c6dc8b0c6.html',
      original_url: 'https://heyzine.com/flip-book/6c6dc8b0c6.html',
      cover_url: 'assets/covers/cover_3.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: false,
      is_active: true
    },
    {
      id: 4,
      slug: '4',
      sort_order: 4,
      number_label: '4.',
      badge_text: '4. SAYI',
      title: '4. Sayı',
      theme: 'Tema: Yeni Yıl ve OKB (Psikolojik Farkındalık)',
      full_title: 'Psikobadem Dergisi — Sayı 4: Yeni Yıl ve OKB',
      issue_type: 'iframe',
      url: 'https://heyzine.com/flip-book/f3134ee752.html',
      original_url: 'https://heyzine.com/flip-book/f3134ee752.html',
      cover_url: 'assets/covers/cover_4.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: false,
      is_active: true
    },
    {
      id: 5,
      slug: '5',
      sort_order: 5,
      number_label: '5.',
      badge_text: '5. SAYI',
      title: '5. Sayı',
      theme: 'Bahar Edisyonu (34 Sayfa Vektörel)',
      full_title: 'Psikobadem Dergisi — Sayı 5: Bahar Edisyonu',
      issue_type: 'native',
      url: '',
      original_url: '',
      cover_url: 'assets/covers/cover_5.webp',
      total_pages: 34,
      pages_path: 'assets/s5_pages',
      is_special: false,
      is_active: true
    },
    {
      id: 6,
      slug: '6',
      sort_order: 6,
      number_label: '6.',
      badge_text: '6. SAYI',
      title: '6. Sayı',
      theme: 'Değişen Dünyada Psikoloji (Mayıs 2026)',
      full_title: 'Psikobadem Dergisi — Sayı 6',
      issue_type: 'iframe',
      url: 'https://heyzine.com/flip-book/8ed8e88479.html#page/1',
      original_url: 'https://heyzine.com/flip-book/8ed8e88479.html#page/1',
      cover_url: 'assets/covers/cover_6.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: false,
      is_active: true
    },
    {
      id: 7,
      slug: '7',
      sort_order: 7,
      number_label: '7.',
      badge_text: '7. SAYI',
      title: '7. Sayı',
      theme: 'Öğrenme ve Adaptasyon (Kasım 2026)',
      full_title: 'Psikobadem Dergisi — Sayı 7: Öğrenme ve Adaptasyon',
      issue_type: 'iframe',
      url: 'https://heyzine.com/flip-book/a1f094fff0.html#page/1',
      original_url: 'https://heyzine.com/flip-book/a1f094fff0.html#page/1',
      cover_url: 'assets/covers/cover_sayi7.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: false,
      is_active: true
    },
    {
      id: 8,
      slug: '8',
      sort_order: 8,
      number_label: '8.',
      badge_text: '8. SAYI',
      title: '8. Sayı',
      theme: 'Renklerin Psikolojisi (Aralık 2026)',
      full_title: 'Psikobadem Dergisi — Sayı 8: Renklerin Psikolojisi',
      issue_type: 'iframe',
      url: 'https://heyzine.com/flip-book/e7a2ecc5c0.html',
      original_url: 'https://heyzine.com/flip-book/e7a2ecc5c0.html',
      cover_url: 'assets/covers/cover_sayi8.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: false,
      is_active: true
    },
    {
      id: 9,
      slug: 'temmuz',
      sort_order: 9,
      number_label: 'ÖZEL • TEMMUZ',
      badge_text: 'ÖZEL • TEMMUZ',
      title: 'Özel Sayı (Temmuz 2026)',
      theme: 'Psikolojinin Tarihi ve Geleceği (31 Sayfa)',
      full_title: 'Psikobadem Dergisi — Özel Sayı: Psikolojinin Tarihi ve Geleceği',
      issue_type: 'native',
      url: '',
      original_url: '',
      cover_url: 'assets/covers/cover_ozel1.webp',
      total_pages: 31,
      pages_path: 'assets/ozel1_pages',
      is_special: true,
      is_active: true
    },
    {
      id: 10,
      slug: 'eylul',
      sort_order: 10,
      number_label: 'ÖZEL SAYI',
      badge_text: 'ÖZEL SAYI',
      title: 'Özel Sayı (Eylül 2026)',
      theme: 'Psikobadem Özel Edisyonu',
      full_title: 'Psikobadem Dergisi — Özel Sayı',
      issue_type: 'iframe',
      url: 'https://heyzine.com/flip-book/551d7bd7ed.html',
      original_url: 'https://heyzine.com/flip-book/551d7bd7ed.html',
      cover_url: 'assets/covers/cover_7.jpg',
      total_pages: 0,
      pages_path: '',
      is_special: true,
      is_active: true
    }
  ]
};
