// Privacy Policy and Terms of Use, in Azerbaijani, Russian and English.
// Put LEND's public contact email here when it exists. While it is empty, the pages show a notice instead.
export const CONTACT_EMAIL = "lend.baku@gmail.com";
export const LEGAL_UPDATED = { az: "18 dekabr 2026", ru: "18 декабря 2026", en: "18 December 2026" };

type Section = [string, string[]];
type Doc = { title: string; intro: string; sections: Section[]; noEmail: string; contactLabel: string; updated: string };

export const LEGAL: Record<"privacy" | "terms", Record<"az" | "ru" | "en", Doc>> = {
  privacy: {
    en: {
      title: "Privacy Policy",
      updated: "Last updated",
      contactLabel: "Contact",
      noEmail: "The contact email will be added here soon. Until then, you can reach us through the people who invited you to LEND.",
      intro: "LEND is a platform in Azerbaijan where people rent things from each other. This policy explains what information we collect, why, who can see it, and what you can ask us to do with it. LEND is in an early testing phase; we will update this page as the service grows.",
      sections: [
        ["1. What we collect", [
          "Account: your name and email address. If you sign up with email, your password is stored only in encrypted (hashed) form by our login provider; we never see it. If you sign in with Google, we receive your name, email address and profile picture link from Google.",
          "Listings: what you write about your item (title, description, category, price, deposit, rules), the city and metro station for pickup, and the photos and videos you upload.",
          "Bookings: which item, the dates, delivery choice, the price, the booking status, pickup and return times, your rating, and a 6-digit pickup code.",
          "Messages between renters and owners, requests and offers on Ask Baku, and your points.",
          "Search alerts you save (the words and category you want to be told about), and the condition photos a renter takes at pickup. Condition photos are shown to the owner of that rental, so both sides have a record if there is a disagreement. We also send rental reminders (pickup day and the day before return) to devices with notifications turned on.",
          "Phone notifications, only if you turn them on: a technical address for your device from your browser's notification service (Google, Apple or Mozilla), so we can tell you about new bookings, messages and support replies. These services deliver the notification but cannot read it. You can turn notifications off at any time in Settings.",
          "On your device only, in your browser's storage: your login session, language, light or dark mode, saved items, recently viewed items and when you last opened notifications. LEND uses no advertising or tracking cookies.",
          "Visit counts: to know how many people use LEND, we count page visits and actions such as a new listing or booking. We do this without cookies and without storing your IP address, and these numbers are not linked to your name.",
          "We do not collect card or bank details (LEND has no online payments yet), your precise location, or identity documents. The identity check shown in the app is a preview and uploads nothing.",
        ]],
        ["2. Why we use it", [
          "To create and run your account, show listings, make and manage bookings, let renters and owners talk, prevent double bookings and misuse, count points, and improve LEND.",
          "We process your data to provide the service you asked for and with your consent, in line with the Law of the Republic of Azerbaijan “On Personal Data”.",
        ]],
        ["3. Who can see what", [
          "Everyone, including visitors without an account: your name, your listings with their photos and videos, the metro station, your Ask Baku requests and your ratings.",
          "Only the renter and the owner of a booking: the booking details and the messages about it. Only the renter can see the pickup code.",
          "We do not sell your data and we do not show advertising.",
        ]],
        ["4. Services we use", [
          "Supabase stores the database, files and logins (servers in the European Union, Ireland). Vercel hosts the website. Google is used only if you choose “Continue with Google”. These providers process data on our behalf, so your data may be stored outside Azerbaijan.",
        ]],
        ["5. How long we keep it", [
          "We keep your data while your account exists. You can delete your account yourself at any time by tapping your name at the top, then Settings → Delete my account: your profile, listings, photos, videos, bookings and messages are removed immediately. Copies in our providers' backups disappear within 30 days. If you write to us instead, we delete your data within 30 days, except where the law requires us to keep something longer.",
        ]],
        ["6. Your rights", [
          "You can ask us to show you the data we hold about you, correct it, delete it, or stop using it. Write to the contact email below and we will answer within 30 days.",
        ]],
        ["7. Security", [
          "All connections are encrypted, and database rules make sure people can only see and change what they are allowed to. No system is perfectly secure, so please use a strong password and tell us if you notice anything wrong.",
        ]],
        ["8. Age", [
          "LEND is for people aged 18 and over. You confirm this when you create an account.",
        ]],
        ["9. Changes", [
          "If we change this policy, we will update the date at the top. If the change is important, we will tell you in the app.",
        ]],
      ],
    },
    az: {
      title: "Məxfilik siyasəti",
      updated: "Son yenilənmə",
      contactLabel: "Əlaqə",
      noEmail: "Əlaqə e-poçtu tezliklə burada olacaq. O vaxta qədər sizi LEND-ə dəvət edən şəxs vasitəsilə bizimlə əlaqə saxlaya bilərsiniz.",
      intro: "LEND Azərbaycanda insanların bir-birindən əşya icarəyə götürdüyü platformadır. Bu siyasət hansı məlumatları topladığımızı, nə üçün topladığımızı, kimin görə bildiyini və bizdən nə tələb edə biləcəyinizi izah edir. LEND hazırda ilkin sınaq mərhələsindədir; xidmət böyüdükcə bu səhifəni yeniləyəcəyik.",
      sections: [
        ["1. Nə toplayırıq", [
          "Hesab: adınız və e-poçt ünvanınız. E-poçtla qeydiyyatdan keçsəniz, şifrəniz giriş xidmətimiz tərəfindən yalnız şifrələnmiş (heş) formada saxlanılır; biz onu heç vaxt görmürük. Google ilə daxil olsanız, Google-dan adınızı, e-poçt ünvanınızı və profil şəklinizin linkini alırıq.",
          "Elanlar: əşyanız haqqında yazdıqlarınız (ad, təsvir, kateqoriya, qiymət, depozit, qaydalar), götürmə üçün şəhər və metro stansiyası, yüklədiyiniz foto və videolar.",
          "Sifarişlər: hansı əşya, tarixlər, çatdırılma seçimi, qiymət, sifarişin statusu, götürmə və qaytarma vaxtı, verdiyiniz qiymət (reytinq) və 6 rəqəmli təhvil kodu.",
          "İcarəçi ilə sahib arasındakı mesajlar, “Bakıdan soruş” bölməsindəki sorğu və təkliflər, xallarınız.",
          "Saxladığınız axtarış bildirişləri (xəbər tutmaq istədiyiniz sözlər və kateqoriya) və kirayəçinin götürmə zamanı çəkdiyi vəziyyət şəkilləri. Vəziyyət şəkilləri həmin kirayənin sahibinə göstərilir ki, mübahisə olarsa hər iki tərəfin qeydi olsun. Bildirişləri aktiv olan cihazlara kirayə xatırlatmaları da göndəririk (götürmə günü və qaytarmadan bir gün əvvəl).",
          "Telefon bildirişləri, yalnız siz yandırsanız: brauzerinizin bildiriş xidmətindən (Google, Apple və ya Mozilla) cihazınızın texniki ünvanı. Bu, yeni sifarişlər, mesajlar və dəstək cavabları barədə sizə xəbər vermək üçündür. Bu xidmətlər bildirişi çatdırır, amma oxuya bilmir. Bildirişləri istənilən vaxt Ayarlarda söndürə bilərsiniz.",
          "Yalnız cihazınızda, brauzerin yaddaşında: giriş sessiyanız, dil, işıqlı və ya qaranlıq rejim, seçilmiş əşyalar, son baxdığınız əşyalar və bildirişləri sonuncu dəfə nə vaxt açdığınız. LEND reklam və ya izləmə kukiləri istifadə etmir.",
          "Ziyarət sayı: LEND-dən neçə nəfərin istifadə etdiyini bilmək üçün səhifə ziyarətlərini və yeni elan və ya sifariş kimi hərəkətləri sayırıq. Bunu kukisiz və IP ünvanınızı saxlamadan edirik; bu rəqəmlər adınızla əlaqələndirilmir.",
          "Kart və ya bank məlumatlarını (LEND-də hələ onlayn ödəniş yoxdur), dəqiq yerinizi və şəxsiyyət sənədlərini toplamırıq. LEND hələ şəxsiyyət yoxlaması etmir.",
        ]],
        ["2. Nə üçün istifadə edirik", [
          "Hesabınızı yaratmaq və idarə etmək, elanları göstərmək, sifarişləri qəbul edib idarə etmək, icarəçi ilə sahibin yazışmasını təmin etmək, eyni günün iki dəfə sifarişinin və sui-istifadənin qarşısını almaq, xalları hesablamaq və LEND-i yaxşılaşdırmaq üçün.",
          "Məlumatlarınızı istədiyiniz xidməti göstərmək üçün və razılığınızla, Azərbaycan Respublikasının “Fərdi məlumatlar haqqında” Qanununa uyğun emal edirik.",
        ]],
        ["3. Kim nəyi görür", [
          "Hamı, o cümlədən hesabı olmayan ziyarətçilər: adınız, elanlarınız və onların foto və videoları, metro stansiyası, “Bakıdan soruş” sorğularınız və reytinqləriniz.",
          "Yalnız sifarişin icarəçisi və sahibi: sifarişin təfərrüatları və onunla bağlı mesajlar. Təhvil kodunu yalnız icarəçi görür.",
          "Məlumatlarınızı satmırıq və reklam göstərmirik.",
        ]],
        ["4. İstifadə etdiyimiz xidmətlər", [
          "Supabase verilənlər bazasını, faylları və girişləri saxlayır (serverlər Avropa İttifaqında, İrlandiyada). Vercel saytı yerləşdirir. Google yalnız “Google ilə davam et” seçdiyiniz halda istifadə olunur. Bu xidmətlər məlumatları bizim adımıza emal edir, buna görə məlumatlarınız Azərbaycandan kənarda saxlanıla bilər.",
        ]],
        ["5. Nə qədər saxlayırıq", [
          "Hesabınız mövcud olduğu müddətdə məlumatlarınızı saxlayırıq. Hesabınızı istənilən vaxt özünüz silə bilərsiniz: yuxarıda adınıza toxunun, sonra Ayarlar → Hesabımı sil. Profiliniz, elanlarınız, foto və videolarınız, sifarişləriniz və mesajlarınız dərhal silinir. Xidmət təminatçılarımızın ehtiyat nüsxələrindəki kopiyalar 30 gün ərzində yox olur. Bizə yazsanız, qanunun daha uzun saxlamağı tələb etdiyi hallar istisna olmaqla, məlumatlarınızı 30 gün ərzində silirik.",
        ]],
        ["6. Hüquqlarınız", [
          "Haqqınızda saxladığımız məlumatları görməyi, düzəltməyi, silməyi və ya istifadəsini dayandırmağı tələb edə bilərsiniz. Aşağıdakı əlaqə e-poçtuna yazın, 30 gün ərzində cavab verəcəyik.",
        ]],
        ["7. Təhlükəsizlik", [
          "Bütün bağlantılar şifrələnir, verilənlər bazasının qaydaları isə hər kəsin yalnız icazəli olanı görüb dəyişə bilməsini təmin edir. Heç bir sistem tam təhlükəsiz deyil, ona görə güclü şifrə istifadə edin və nəsə qəribə görsəniz, bizə bildirin.",
        ]],
        ["8. Yaş", [
          "LEND 18 yaş və yuxarı şəxslər üçündür. Hesab yaradarkən bunu təsdiq edirsiniz.",
        ]],
        ["9. Dəyişikliklər", [
          "Bu siyasəti dəyişsək, yuxarıdakı tarixi yeniləyəcəyik. Dəyişiklik vacibdirsə, tətbiqdə sizə xəbər verəcəyik.",
        ]],
      ],
    },
    ru: {
      title: "Политика конфиденциальности",
      updated: "Последнее обновление",
      contactLabel: "Контакты",
      noEmail: "Адрес почты для связи скоро появится здесь. До этого вы можете связаться с нами через человека, который пригласил вас в LEND.",
      intro: "LEND — платформа в Азербайджане, где люди берут вещи в аренду друг у друга. Эта политика объясняет, какие данные мы собираем, зачем, кто их видит и что вы можете попросить нас с ними сделать. LEND находится на ранней стадии тестирования; мы будем обновлять эту страницу по мере развития сервиса.",
      sections: [
        ["1. Что мы собираем", [
          "Аккаунт: ваше имя и адрес электронной почты. Если вы регистрируетесь по почте, пароль хранится нашим сервисом входа только в зашифрованном (хешированном) виде; мы его никогда не видим. Если вы входите через Google, мы получаем от Google ваше имя, почту и ссылку на фото профиля.",
          "Объявления: то, что вы пишете о вещи (название, описание, категория, цена, залог, правила), город и станция метро для получения, загруженные фото и видео.",
          "Брони: какая вещь, даты, выбор доставки, цена, статус брони, время получения и возврата, ваша оценка и 6-значный код передачи.",
          "Сообщения между арендатором и владельцем, запросы и предложения в разделе «Спроси Баку», ваши баллы.",
          "Сохранённые вами оповещения о поиске (слова и категория, о которых вы хотите узнавать) и фото состояния, которые арендатор делает при получении. Фото состояния видит владелец этой аренды, чтобы у обеих сторон была запись на случай спора. Мы также отправляем напоминания об аренде (в день получения и за день до возврата) на устройства с включёнными уведомлениями.",
          "Уведомления на телефон, только если вы их включили: технический адрес вашего устройства в службе уведомлений браузера (Google, Apple или Mozilla), чтобы сообщать о новых бронях, сообщениях и ответах поддержки. Эти службы доставляют уведомление, но не могут его прочитать. Уведомления можно выключить в любой момент в Настройках.",
          "Только на вашем устройстве, в памяти браузера: сессия входа, язык, светлая или тёмная тема, избранное, недавно просмотренные вещи и время, когда вы последний раз открывали уведомления. LEND не использует рекламные или отслеживающие cookie.",
          "Подсчёт посещений: чтобы знать, сколько людей пользуется LEND, мы считаем посещения страниц и действия, например новое объявление или бронь. Мы делаем это без cookie и без сохранения вашего IP-адреса, и эти цифры не связаны с вашим именем.",
          "Мы не собираем данные карт и банковских счетов (онлайн-оплаты в LEND пока нет), ваше точное местоположение и документы, удостоверяющие личность. LEND пока не проверяет личность.",
        ]],
        ["2. Зачем мы их используем", [
          "Чтобы создать и вести ваш аккаунт, показывать объявления, оформлять и вести брони, дать арендатору и владельцу общаться, не допускать двойных броней и злоупотреблений, начислять баллы и улучшать LEND.",
          "Мы обрабатываем данные для оказания запрошенной вами услуги и с вашего согласия, в соответствии с Законом Азербайджанской Республики «О персональных данных».",
        ]],
        ["3. Кто что видит", [
          "Все, включая посетителей без аккаунта: ваше имя, объявления с фото и видео, станция метро, ваши запросы в «Спроси Баку» и оценки.",
          "Только арендатор и владелец брони: детали брони и сообщения о ней. Код передачи видит только арендатор.",
          "Мы не продаём ваши данные и не показываем рекламу.",
        ]],
        ["4. Сервисы, которые мы используем", [
          "Supabase хранит базу данных, файлы и данные входа (серверы в Европейском союзе, Ирландия). Vercel размещает сайт. Google используется, только если вы выбираете «Продолжить с Google». Эти сервисы обрабатывают данные по нашему поручению, поэтому ваши данные могут храниться за пределами Азербайджана.",
        ]],
        ["5. Как долго мы храним данные", [
          "Мы храним данные, пока существует ваш аккаунт. Вы можете сами удалить аккаунт в любой момент: нажмите на своё имя вверху, затем Настройки → Удалить мой аккаунт. Профиль, объявления, фото, видео, брони и сообщения удаляются сразу. Копии в резервных копиях наших провайдеров исчезают в течение 30 дней. Если вы напишете нам, мы удалим данные в течение 30 дней, кроме случаев, когда закон требует хранить что-то дольше.",
        ]],
        ["6. Ваши права", [
          "Вы можете попросить показать данные, которые мы о вас храним, исправить их, удалить или прекратить их использование. Напишите на почту для связи ниже — мы ответим в течение 30 дней.",
        ]],
        ["7. Безопасность", [
          "Все соединения шифруются, а правила базы данных позволяют людям видеть и менять только то, что им разрешено. Ни одна система не защищена полностью, поэтому используйте надёжный пароль и сообщите нам, если заметите что-то странное.",
        ]],
        ["8. Возраст", [
          "LEND предназначен для людей от 18 лет. Вы подтверждаете это при создании аккаунта.",
        ]],
        ["9. Изменения", [
          "Если мы изменим эту политику, мы обновим дату вверху страницы. О важных изменениях мы сообщим в приложении.",
        ]],
      ],
    },
  },

  terms: {
    en: {
      title: "Terms of Use",
      updated: "Last updated",
      contactLabel: "Contact",
      noEmail: "The contact email will be added here soon. Until then, you can reach us through the people who invited you to LEND.",
      intro: "These terms are the rules for using LEND. By creating an account you agree to them. Please read them; they are written to be short and clear. LEND is in an early testing phase, so some parts of the service are still being built.",
      sections: [
        ["1. What LEND is", [
          "LEND connects people who own things (owners) with people who want to rent them (renters). The rental agreement is between the owner and the renter. LEND does not own the items, is not a party to the rental and does not check every item in person.",
        ]],
        ["2. Your account", [
          "You must be 18 or older and give your real name and a working email address. Keep your password private; you are responsible for what happens in your account. One account per person.",
        ]],
        ["3. Listing an item", [
          "You may only list items you own or are allowed to rent out. Describe them honestly, with real photos, and keep the calendar up to date. Items must be legal, safe and in working order.",
          "Not allowed: weapons, drugs or medicines, alcohol and tobacco, stolen or counterfeit goods, animals, and anything that needs a licence the renter does not have.",
        ]],
        ["4. Booking and price", [
          "The price shown when you book is the full price: the owner's price per day for the length you choose (the daily price, a lower weekly price from 7 days, or a lower monthly price from 28 days if the owner allows monthly rentals) times the number of days, plus ₼10 for delivery if chosen. While LEND is being tested, LEND charges no service fee. If LEND starts charging a fee, it will be shown clearly before you book and these Terms will be updated first.",
          "During the testing phase LEND does not take online payments. The renter pays the owner directly, usually in cash at pickup, and the deposit is agreed between them and held by the owner until the item comes back.",
        ]],
        ["5. Handover and return", [
          "At pickup the renter shows the 6-digit code and the owner enters it in LEND; this starts the rental. We recommend that both sides photograph the item's condition. The renter returns the item on time and in the same condition; the owner enters the code again to finish the rental.",
        ]],
        ["6. Damage, loss and disputes", [
          "The renter is responsible for damage beyond normal use and for loss or theft during the rental, and must tell the owner straight away. Owners and renters should first try to agree using the handover photos and messages. LEND may help, but is not responsible for the outcome. LEND does not currently provide insurance.",
        ]],
        ["7. Cancelling", [
          "A booking can be cancelled in the app by the renter or the owner before the pickup has been confirmed. Cancelling is free during the testing phase.",
        ]],
        ["8. Behaviour", [
          "Be honest and respectful. Do not use LEND for fraud, spam, harassment or discrimination, and do not try to break or misuse the app.",
        ]],
        ["9. Your content", [
          "You keep the rights to the photos, videos and text you add. You allow LEND to show them on the service so that others can see your listing.",
        ]],
        ["10. Points", [
          "Points and levels are a thank-you for using LEND. They have no money value and cannot be exchanged for cash.",
        ]],
        ["11. Our responsibility", [
          "We provide LEND as it is and try to keep it working well, but we cannot promise it will always be available or error-free. As far as the law allows, LEND is not responsible for the items, for what owners and renters do, or for indirect losses.",
        ]],
        ["12. Removing content and accounts", [
          "We may remove listings, requests or messages, or suspend accounts, that break these terms or the law.",
        ]],
        ["13. Law", [
          "These terms are governed by the law of the Republic of Azerbaijan. Disputes are decided by the courts of Baku.",
        ]],
        ["14. Changes", [
          "If we change these terms, we will update the date at the top and tell you in the app if the change is important. If you keep using LEND after that, you accept the new terms.",
        ]],
      ],
    },
    az: {
      title: "İstifadə şərtləri",
      updated: "Son yenilənmə",
      contactLabel: "Əlaqə",
      noEmail: "Əlaqə e-poçtu tezliklə burada olacaq. O vaxta qədər sizi LEND-ə dəvət edən şəxs vasitəsilə bizimlə əlaqə saxlaya bilərsiniz.",
      intro: "Bu şərtlər LEND-dən istifadə qaydalarıdır. Hesab yaratmaqla onlarla razılaşırsınız. Zəhmət olmasa oxuyun; onları qısa və aydın yazmağa çalışmışıq. LEND ilkin sınaq mərhələsindədir, ona görə xidmətin bəzi hissələri hələ hazırlanır.",
      sections: [
        ["1. LEND nədir", [
          "LEND əşya sahiblərini (sahiblər) onları icarəyə götürmək istəyənlərlə (icarəçilər) əlaqələndirir. İcarə müqaviləsi sahib ilə icarəçi arasındadır. LEND əşyaların sahibi deyil, icarənin tərəfi deyil və hər əşyanı şəxsən yoxlamır.",
        ]],
        ["2. Hesabınız", [
          "18 yaşdan yuxarı olmalı, real adınızı və işlək e-poçt ünvanınızı göstərməlisiniz. Şifrənizi heç kimə verməyin; hesabınızda baş verənlərə görə siz cavabdehsiniz. Hər şəxsə bir hesab.",
        ]],
        ["3. Əşya yerləşdirmək", [
          "Yalnız sizə məxsus olan və ya icarəyə verməyə icazəniz olan əşyaları yerləşdirə bilərsiniz. Onları dürüst, real fotolarla təsvir edin və təqvimi aktual saxlayın. Əşyalar qanuni, təhlükəsiz və işlək olmalıdır.",
          "Qadağandır: silah, narkotik və ya dərman, spirtli içki və tütün, oğurlanmış və ya saxta mallar, heyvanlar və icarəçinin olmadığı lisenziya tələb edən hər şey.",
        ]],
        ["4. Sifariş və qiymət", [
          "Sifariş zamanı göstərilən qiymət tam qiymətdir: seçdiyiniz müddət üçün sahibin gündəlik qiyməti (adi qiymət, 7 gündən aşağı həftəlik qiymət və ya sahib aylıq icarəyə icazə veribsə, 28 gündən aşağı aylıq qiymət) vurulsun günlərin sayına, üstəgəl seçilibsə ₼10 çatdırılma. LEND sınaq mərhələsində olduğu müddətdə LEND heç bir xidmət haqqı almır. LEND haqq almağa başlasa, bu, sifarişdən əvvəl aydın göstəriləcək və bu Şərtlər əvvəlcədən yenilənəcək.",
          "Sınaq mərhələsində LEND onlayn ödəniş qəbul etmir. İcarəçi ödənişi birbaşa sahibə, adətən götürərkən nağd edir; depozit tərəflər arasında razılaşdırılır və əşya qaytarılana qədər sahibdə qalır.",
        ]],
        ["5. Təhvil və qaytarma", [
          "Götürərkən icarəçi 6 rəqəmli kodu göstərir, sahib onu LEND-də daxil edir; bu, icarəni başladır. Hər iki tərəfə əşyanın vəziyyətinin şəklini çəkməyi tövsiyə edirik. İcarəçi əşyanı vaxtında və eyni vəziyyətdə qaytarır; sahib icarəni bitirmək üçün kodu yenidən daxil edir.",
        ]],
        ["6. Zədə, itki və mübahisələr", [
          "İcarəçi adi istifadədən artıq zədəyə, icarə müddətində itkiyə və ya oğurluğa görə cavabdehdir və bu barədə sahibə dərhal xəbər verməlidir. Sahib və icarəçi əvvəlcə təhvil fotoları və mesajlar əsasında razılaşmağa çalışmalıdır. LEND kömək edə bilər, lakin nəticəyə görə məsuliyyət daşımır. LEND hazırda sığorta təqdim etmir.",
        ]],
        ["7. Ləğv", [
          "Sifarişi götürmə təsdiqlənənə qədər icarəçi və ya sahib tətbiqdə ləğv edə bilər. Sınaq mərhələsində ləğv pulsuzdur.",
        ]],
        ["8. Davranış", [
          "Dürüst və hörmətli olun. LEND-dən fırıldaqçılıq, spam, təhqir və ya ayrı-seçkilik üçün istifadə etməyin, tətbiqi sındırmağa və ya ondan sui-istifadə etməyə çalışmayın.",
        ]],
        ["9. Məzmununuz", [
          "Əlavə etdiyiniz foto, video və mətnlərə hüquqlar sizdə qalır. Başqalarının elanınızı görməsi üçün LEND-ə onları xidmətdə göstərməyə icazə verirsiniz.",
        ]],
        ["10. Xallar", [
          "Xallar və səviyyələr LEND-dən istifadəyə görə təşəkkürdür. Onların pul dəyəri yoxdur və nağd pula dəyişdirilə bilməz.",
        ]],
        ["11. Məsuliyyətimiz", [
          "LEND-i olduğu kimi təqdim edirik və onun yaxşı işləməsinə çalışırıq, lakin həmişə əlçatan və xətasız olacağına zəmanət verə bilmərik. Qanunun icazə verdiyi həddə LEND əşyalara, sahib və icarəçilərin hərəkətlərinə və dolayı itkilərə görə məsuliyyət daşımır.",
        ]],
        ["12. Məzmun və hesabların silinməsi", [
          "Bu şərtləri və ya qanunu pozan elanları, sorğuları və mesajları silə, hesabları dayandıra bilərik.",
        ]],
        ["13. Qanun", [
          "Bu şərtlər Azərbaycan Respublikasının qanunvericiliyi ilə tənzimlənir. Mübahisələrə Bakı şəhəri məhkəmələri baxır.",
        ]],
        ["14. Dəyişikliklər", [
          "Bu şərtləri dəyişsək, yuxarıdakı tarixi yeniləyəcək, dəyişiklik vacibdirsə, tətbiqdə xəbər verəcəyik. Bundan sonra LEND-dən istifadəyə davam etsəniz, yeni şərtləri qəbul etmiş olursunuz.",
        ]],
      ],
    },
    ru: {
      title: "Условия использования",
      updated: "Последнее обновление",
      contactLabel: "Контакты",
      noEmail: "Адрес почты для связи скоро появится здесь. До этого вы можете связаться с нами через человека, который пригласил вас в LEND.",
      intro: "Эти условия — правила пользования LEND. Создавая аккаунт, вы с ними соглашаетесь. Пожалуйста, прочитайте их: мы старались писать коротко и понятно. LEND находится на ранней стадии тестирования, поэтому некоторые части сервиса ещё в разработке.",
      sections: [
        ["1. Что такое LEND", [
          "LEND соединяет людей, у которых есть вещи (владельцы), с теми, кто хочет их арендовать (арендаторы). Договор аренды заключается между владельцем и арендатором. LEND не владеет вещами, не является стороной аренды и не проверяет каждую вещь лично.",
        ]],
        ["2. Ваш аккаунт", [
          "Вам должно быть не меньше 18 лет; укажите настоящее имя и рабочую почту. Никому не сообщайте пароль: вы отвечаете за всё, что происходит в вашем аккаунте. Один аккаунт на человека.",
        ]],
        ["3. Размещение вещей", [
          "Размещайте только вещи, которые принадлежат вам или которые вам разрешено сдавать. Описывайте их честно, с настоящими фото, и держите календарь актуальным. Вещи должны быть законными, безопасными и исправными.",
          "Запрещено: оружие, наркотики и лекарства, алкоголь и табак, краденые и поддельные товары, животные, а также всё, что требует лицензии, которой нет у арендатора.",
        ]],
        ["4. Бронирование и цена", [
          "Цена при бронировании — полная: цена владельца за день для выбранного срока (обычная, более низкая недельная от 7 дней или месячная от 28 дней, если владелец разрешает аренду на месяц), умноженная на число дней, плюс ₼10 за доставку, если она выбрана. Пока LEND тестируется, LEND не берёт сервисный сбор. Если LEND начнёт брать сбор, он будет чётко показан до бронирования, а эти Условия будут обновлены заранее.",
          "На этапе тестирования LEND не принимает онлайн-оплату. Арендатор платит владельцу напрямую, обычно наличными при получении; залог стороны согласуют между собой, и он хранится у владельца до возврата вещи.",
        ]],
        ["5. Передача и возврат", [
          "При получении арендатор показывает 6-значный код, а владелец вводит его в LEND — так начинается аренда. Мы советуем обеим сторонам сфотографировать состояние вещи. Арендатор возвращает вещь вовремя и в том же состоянии; владелец снова вводит код, чтобы завершить аренду.",
        ]],
        ["6. Повреждения, потеря и споры", [
          "Арендатор отвечает за повреждения сверх обычного использования, а также за потерю или кражу во время аренды и должен сразу сообщить об этом владельцу. Владелец и арендатор сначала пытаются договориться, опираясь на фото передачи и переписку. LEND может помочь, но не отвечает за результат. Сейчас LEND не предоставляет страховку.",
        ]],
        ["7. Отмена", [
          "Бронь может отменить в приложении арендатор или владелец до подтверждения получения. На этапе тестирования отмена бесплатна.",
        ]],
        ["8. Поведение", [
          "Будьте честны и уважительны. Не используйте LEND для мошенничества, спама, оскорблений или дискриминации и не пытайтесь взломать приложение или злоупотреблять им.",
        ]],
        ["9. Ваш контент", [
          "Права на добавленные вами фото, видео и тексты остаются за вами. Вы разрешаете LEND показывать их в сервисе, чтобы другие могли видеть ваше объявление.",
        ]],
        ["10. Баллы", [
          "Баллы и уровни — это благодарность за пользование LEND. Они не имеют денежной стоимости и не обмениваются на деньги.",
        ]],
        ["11. Наша ответственность", [
          "Мы предоставляем LEND «как есть» и стараемся, чтобы он работал хорошо, но не можем гарантировать, что он всегда будет доступен и без ошибок. В пределах, разрешённых законом, LEND не отвечает за вещи, действия владельцев и арендаторов и за косвенные убытки.",
        ]],
        ["12. Удаление контента и аккаунтов", [
          "Мы можем удалять объявления, запросы и сообщения или приостанавливать аккаунты, нарушающие эти условия или закон.",
        ]],
        ["13. Применимое право", [
          "Эти условия регулируются законодательством Азербайджанской Республики. Споры рассматриваются судами города Баку.",
        ]],
        ["14. Изменения", [
          "Если мы изменим условия, мы обновим дату вверху и сообщим в приложении о важных изменениях. Продолжая пользоваться LEND после этого, вы принимаете новые условия.",
        ]],
      ],
    },
  },
};
