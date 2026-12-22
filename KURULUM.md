# Matematik Atölyesi — Kurulum

## Ortak yorumlar ve videolar

Site, ortak yorumları ve videoları Supabase üzerinden yükler. Supabase projesinde yorum tablosu ve `lesson-videos` depolama alanı önceden kurulmuş olmalı. Bu depolamanın SQL kurulum dosyası bu projeden kaldırıldı. Daha önce kurulmuş Supabase projesindeki yorumlar silinmez.

Supabase projenin **Project URL** ve **anon/public key** değerlerini `site-config.js` içine yaz:

   ```js
   window.MATEMATIK_CONFIG = {
     supabaseUrl: "https://proje-kimligi.supabase.co",
     supabaseAnonKey: "sb_publishable_...",
   };
   ```

Supabase Dashboard'da **Authentication → Users** bölümünden `mmm@gmail.com` adresiyle yönetici kullanıcısı oluştur. Açık kayıt (public sign-up) özelliğini kapalı tut. `index.html`, `styles.css`, `script.js` ve `site-config.js` dosyalarını bir web sunucusunda yayımla.

Yalnızca Supabase'in tarayıcıda kullanılmak üzere tasarlanmış `anon`/publishable anahtarını kullan. `service_role` anahtarını bu siteye veya istemci koduna koyma. Ziyaretçiler yorumları okuyup ekleyebilir; silme yetkisi yalnızca `mmm@gmail.com` yönetici hesabındadır. Site sahibi video bölümündeki **Video ekle** düğmesinden aynı e-posta ve Supabase hesabı parolasıyla giriş yapar; bu oturum video yükleme ve yorum silme düğmelerini açar.

Yorumlar herkese açık olacağından öğrencilerden kişisel/özel bilgi isteme. Yorum alanında giriş veya spam sınırlama yoktur; herkese açık yorumları düzenli olarak kontrol et.

## Kişisel bağlantılar

WhatsApp, e-posta ve Instagram hedeflerini `site-config.js` içindeki `whatsappPhone`, `email` ve `instagramUsername` alanlarından güncelle. Telefon numarasını ülke koduyla gir; örneğin `905551112233`. Instagram alanına `@` işareti olmadan kullanıcı adını yaz.

Supabase bağlantısı henüz ayarlı değilse video seçme alanı dosyaları yalnızca o tarayıcıda önizler. Supabase bağlantısı ve gerekli tablo/depolama alanı kurulduğunda videolar ortak depoya yüklenir ve bütün ziyaretçilere görünür.
