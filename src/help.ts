// Help center: common questions, in Azerbaijani, Russian and English.
type QA = [string, string];
export const FAQ: Record<"az" | "ru" | "en", QA[]> = {
  en: [
    ["How does renting on LEND work?", "Find an item, pick your dates in the calendar and book. Then message the owner to agree where to meet near the metro (or choose delivery). At pickup you show your 6-digit code. The owner enters it, and the rental starts. When you bring it back, the owner enters the code again."],
    ["How do I pay?", "While LEND is being tested, you pay the owner directly, usually in cash at pickup. The price you see when booking already includes discounts and delivery. LEND takes no fee while it's being tested. Online card payments are coming."],
    ["What is the deposit?", "Some owners ask for a deposit. You give it at pickup and get it back when you return the item in the same condition."],
    ["What if something breaks?", "Tell the owner straight away in the chat. Take photos at pickup so you both have a record of how the item looked. Most problems are solved with those photos. If you can't agree, write to us here."],
    ["How do I list my own item?", "Tap “List an item”, add a clear photo (a short video helps too), set your price and deposit, and choose the nearest metro station. You can edit the listing or block days when you're busy from Profile → My Listings."],
    ["Can I cancel a booking?", "Yes. Before the pickup is confirmed, the renter or the owner can cancel from Profile → My Bookings. It's free while LEND is in testing."],
    ["Is my data safe?", "Connections are encrypted, and only the renter and owner of a booking can see its details and messages. Read more in our Privacy Policy."],
    ["I forgot my password", "On the log in window, tap “Forgot password?”, enter your email, and we'll send you a link to choose a new one."],
  ],
  az: [
    ["LEND-də icarə necə işləyir?", "Əşyanı tapın, təqvimdə tarixləri seçin və sifariş edin. Sonra metro yaxınlığında görüş yerini razılaşdırmaq üçün sahibinə yazın (və ya çatdırılmanı seçin). Götürərkən 6 rəqəmli kodunuzu göstərirsiniz. Sahibi onu daxil edir və icarə başlayır. Qaytaranda sahibi kodu yenidən daxil edir."],
    ["Necə ödəyirəm?", "LEND sınaq mərhələsində olduğu müddətdə ödənişi birbaşa sahibə, adətən götürərkən nağd edirsiniz. Sifariş zamanı gördüyünüz qiymətə endirimlər və çatdırılma artıq daxildir. Sınaq mərhələsində LEND heç bir haqq almır. Onlayn kart ödənişi tezliklə olacaq."],
    ["Depozit nədir?", "Bəzi sahiblər depozit istəyir. Onu götürərkən verirsiniz və əşyanı eyni vəziyyətdə qaytaranda geri alırsınız."],
    ["Nəsə xarab olsa nə edim?", "Dərhal çatda sahibə yazın. Götürərkən şəkil çəkin ki, hər ikinizdə əşyanın necə olduğuna dair sübut olsun. Problemlərin çoxu bu şəkillərlə həll olunur. Razılaşa bilməsəniz, bura bizə yazın."],
    ["Öz əşyamı necə yerləşdirim?", "“Əşya yerləşdir” düyməsinə basın, aydın foto (qısa video da kömək edir) əlavə edin, qiymət və depoziti təyin edin, ən yaxın metro stansiyasını seçin. Elanı redaktə etmək və məşğul olduğunuz günləri bağlamaq üçün: Profil → Elanlarım."],
    ["Sifarişi ləğv edə bilərəmmi?", "Bəli. Götürmə təsdiqlənənə qədər icarəçi və ya sahib Profil → Sifarişlərim bölməsindən ləğv edə bilər. Sınaq mərhələsində ləğv pulsuzdur."],
    ["Məlumatlarım təhlükəsizdirmi?", "Bağlantılar şifrələnir, sifarişin təfərrüatlarını və mesajlarını yalnız onun icarəçisi və sahibi görür. Ətraflı: Məxfilik siyasəti."],
    ["Şifrəmi unutmuşam", "Giriş pəncərəsində “Şifrəni unutmusunuz?” düyməsinə basın, e-poçtunuzu yazın, yeni şifrə seçmək üçün sizə link göndərəcəyik."],
  ],
  ru: [
    ["Как работает аренда в LEND?", "Найдите вещь, выберите даты в календаре и забронируйте. Затем напишите владельцу, чтобы договориться о встрече у метро (или выберите доставку). При получении покажите свой 6-значный код. Владелец вводит его, и аренда начинается. Когда вы возвращаете вещь, он вводит код ещё раз."],
    ["Как платить?", "Пока LEND тестируется, вы платите владельцу напрямую, обычно наличными при получении. Цена при бронировании уже включает скидки и доставку. Пока LEND тестируется, он не берёт никаких сборов. Онлайн-оплата картой скоро появится."],
    ["Что такое залог?", "Некоторые владельцы просят залог. Вы отдаёте его при получении и получаете обратно, когда возвращаете вещь в том же состоянии."],
    ["Что делать, если что-то сломалось?", "Сразу напишите владельцу в чат. Фотографируйте вещь при получении, чтобы у обоих была запись её состояния. Большинство вопросов решается по этим фото. Если не получается договориться — напишите нам здесь."],
    ["Как сдать свою вещь?", "Нажмите «Сдать вещь», добавьте чёткое фото (короткое видео тоже помогает), укажите цену и залог и выберите ближайшую станцию метро. Редактировать объявление и закрывать занятые дни можно в Профиль → Мои объявления."],
    ["Можно ли отменить бронь?", "Да. До подтверждения получения арендатор или владелец может отменить бронь в Профиль → Мои брони. Пока LEND тестируется, отмена бесплатна."],
    ["Мои данные в безопасности?", "Соединения шифруются, а детали брони и сообщения видят только её арендатор и владелец. Подробнее — в Политике конфиденциальности."],
    ["Я забыл пароль", "В окне входа нажмите «Забыли пароль?», введите почту — мы пришлём ссылку, чтобы выбрать новый пароль."],
  ],
};
