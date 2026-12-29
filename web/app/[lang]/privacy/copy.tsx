// /privacy text (KVKK aydınlatma metni and privacy notice) in Turkish and English.
// Every line must match what the code does; check web/, extension/, mobile/, supabase/, agent/
// and program/ before changing it, and change both languages together.
import Link from "@/app/SiteLink";
import type { Lang } from "../../i18n-copy";
import { CONTACT_EMAIL, PRIVACY_UPDATED } from "../../legal/contact";
import type { LegalCopy } from "../../legal/LegalPage";

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

export const privacyCopy: Record<Lang, LegalCopy> = {
  tr: {
    title: "Gizlilik ve KVKK aydınlatma metni",
    updated: PRIVACY_UPDATED.tr,
    intro: (
      <>
        <p>
          Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun (KVKK) 10. maddesi uyarınca CashDiff’in web sitesi,
          paneli, Chrome eklentisi ve Android uygulamasında hangi kişisel verileri, neden ve nasıl işlediğimizi anlatır.
        </p>
        <p>
          Kısaca: <strong>adınızı, adresinizi, telefon numaranızı ya da kimlik numaranızı istemeyiz.</strong> Bir alışverişi korumak için
          ürünü, fiyatı, tarihi ve ödeme cüzdanınızın adresini tutarız. Gerçek bir mağazadaki sipariş numaranızı saklamayız; yalnızca tek yönlü bir özetini (hash) tutarız. Reklam ya da analiz takibi yapmayız.
        </p>
      </>
    ),
    sections: [
      {
        id: "sorumlu",
        title: "Veri sorumlusu",
        body: (
          <p>
            Veri sorumlusu, CashDiff’in kurucuları Selim Suna ve Barış Parlak’tır (birlikte). Henüz bir şirket kurulmadı; kurulduğunda bu
            metni güncelleriz. Bize {mail} adresinden ulaşabilirsiniz.
          </p>
        ),
      },
      {
        id: "veriler",
        title: "Hangi verileri işliyoruz?",
        body: (
          <>
            <h3>Hesap</h3>
            <ul>
              <li>
                <strong>Android uygulaması:</strong> cüzdanınızla “Sign In With Solana” imzası atarak giriş yaparsınız. Hesabınız
                cüzdan adresinize bağlıdır; e-posta istemeyiz. Supabase’in giriş sistemi imzayı doğrular; cüzdan adresinizi hesabınızın kimliği olarak, giriş kayıtlarıyla (zaman, IP adresi, cihaz) birlikte tutar. Uygulamaya cüzdanla girişten önce e-posta koduyla girdiyseniz bu hesap ve e-posta adresiniz, silinmelerini talep edene kadar saklanır.
              </li>
              <li>
                <strong>Web paneli ve Chrome eklentisi:</strong> e-posta adresinize gönderilen tek kullanımlık bir kodla giriş
                yaparsınız. E-posta adresiniz ve giriş kayıtlarınız (zaman, IP adresi, cihaz) Supabase’in giriş sisteminde tutulur.
              </li>
              <li>
                <strong>Ödeme cüzdanı adresi:</strong> ödemelerin gönderileceği Solana adresi. Panelde isterseniz Pollar ile
                Google ya da e-postayla bir cüzdan da oluşturabilirsiniz. Bu durumda giriş işlemini Pollar işler.
              </li>
            </ul>

            <h3>Korunan alışverişler</h3>
            <ul>
              <li>Ürün bağlantısı ve adı, mağaza, ödediğiniz fiyat, alışveriş tarihi.</li>
              <li>
                <strong>Sipariş numarası:</strong> yalnızca kaydı doğrulamak ve aynı siparişin iki kez korunmasını önlemek için
                gönderilir. Sunucuda tek yönlü bir özete (SHA-256) çevrilir; CashDiff’in koruma kayıtlarında numaranın kendisi saklanmaz. Bizim işlettiğimiz demo mağaza ise, her mağaza gibi, kendi sipariş numaralarını kendi kaydında açık olarak tutar.
              </li>
              <li>Ajanımızın ürün sayfasında gördüğü fiyat, korumanın durumu, yapılan ödemeler ve işlem kayıtları.</li>
              <li>
                Demo mağazada: siparişin CashDiff üzerinden yapılıp yapılmadığı ve iade edilip edilmediği (sipariş numarasının
                özetiyle eşleştirilir). Demo mağaza ad, adres ya da e-posta toplamaz.
              </li>
              <li>
                <strong>Eklentideki “gölge mod”:</strong> desteklenmeyen mağazalardaki bir alışverişi kaydetmeyi seçerseniz ürün
                bağlantısı ve adı, ödediğiniz fiyat, sayfadaki fiyat, kategori, satıcı ve tarih. Bunları fiyat düşüşlerini ölçmek
                için kullanırız; ödeme yapılmaz.
              </li>
            </ul>

            <h3>Bildirimler</h3>
            <ul>
              <li>
                Uygulamada bildirimlere izin verirseniz telefonunuzun bildirim anahtarı (Expo push token). Ödeme yapıldığında
                tutarı ve farkı bildirimle göndeririz. Takip başladığında gelen bildirim telefonunuzda yerel olarak oluşturulur. Eklenti de ödeme yapıldığında ödeme kayıtlarınızı kullanarak tarayıcınızda bir Chrome bildirimi gösterir.
              </li>
            </ul>

            <h3>Bekleme listesi ve geri bildirim</h3>
            <ul>
              <li>Bekleme listesine katılırsanız e-posta adresiniz.</li>
              <li>Geri bildirim ve mağaza pilotu formlarında mesajınızı, konuyu, dili ve yanıt isterseniz e-posta adresinizi kaydederiz. Müşteri bilgisi veya sipariş numarası paylaşmayın.</li>
            </ul>

            <h3>Sesli asistan (Ask CashDiff)</h3>
            <ul>
              <li>
                Paneldeki sesli asistanı başlatırsanız mikrofonunuzdan gelen ses doğrudan tarayıcınızdan ElevenLabs’e gider. Asistanın
                cevap verebilmesi için en fazla 20 alışverişinizin özeti de gönderilir: ürün adı, tarih, durum, ödediğiniz fiyat ve en
                düşük fiyat, düşüş, ödeme ve bitiş tarihi. Bağlantı, cüzdan adresi, e-posta ya da sipariş özeti gönderilmez. ElevenLabs görüşmenin metnini ve sesini, bizim ElevenLabs’teki ayarlarımıza göre bir süre saklayabilir.
              </li>
            </ul>

            <h3>Cihazınızda tutulanlar ve çerezler</h3>
            <ul>
              <li>
                <code>lang</code> çerezi: dil tercihiniz, 1 yıl. Reklam ya da analiz çerezi kullanmayız.
              </li>
              <li>
                Oturum bilgisi: tarayıcınızın yerel depolamasında, eklentinin <code>chrome.storage</code> alanında ya da
                uygulamanın cihaz depolamasında. Panelde son kullandığınız cüzdan ve oturumunuzu eklentiyle paylaşıp paylaşmadığınız; Pollar yüklendiğinde onun oturum anahtarı. Uygulamada bildirim anahtarınız ve cüzdan bağlantınız (adres ve cüzdanın verdiği yetki). Eklentide size daha önce gösterilen ödemeler.
              </li>
              <li>
                Demo mağaza: CashDiff bağlantısıyla gelirseniz 30 günlük bir <code>aff</code> çerezi ve dil çerezi.
              </li>
            </ul>

            <h3>Kayıtlar (log)</h3>
            <ul>
              <li>
                Barındırma hizmetlerimiz (Vercel, Supabase) her istekte IP adresi gibi teknik kayıtlar tutar. Bir hata olursa
                hata mesajı bu kayıtlara düşebilir.
              </li>
              <li>
                Fiyat ajanının kayıtları ekibin bilgisayarında tutulur: mağaza, ürün bağlantısı, fiyat, koruma ve işlem numaraları. Cüzdan adresi
                ya da e-posta içermez.
              </li>
            </ul>

            <h3>Toplamadıklarımız</h3>
            <ul>
              <li>Ad, soyad, adres, telefon, T.C. kimlik numarası, kart bilgisi.</li>
              <li>
                Gezinme geçmişiniz. Eklenti kendiliğinden yalnızca demo mağazanın sipariş sayfalarında çalışır; başka bir sayfayı
                yalnızca eklentiyi o sekmede açtığınızda okur. Uygulama başka uygulamaların bildirimlerini okumaz.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "zincir",
        title: "Solana’daki kayıtlar herkese açıktır ve silinemez",
        body: (
          <>
            <p>
              Bir koruma açıldığında ve ödeme yapıldığında, şu bilgiler Solana (şu an devnet) üzerine yazılır: ödeme cüzdanınızın
              adresi, ürün bağlantısının özeti, sipariş numarasının özeti, ajanımızın ürün sayfasında okuduğu alış fiyatı, başlangıç ve bitiş tarihi, durum ve
              ödeme tutarı.
            </p>
            <p>
              Blokzincir kayıtları herkes tarafından görülebilir ve değiştirilemez; biz de silemeyiz. Ürün özeti, herkese açık
              ürün listesiyle eşleştirilebilir, bu yüzden bir cüzdanın hangi ürünü hangi fiyata koruduğu görülebilir. Sipariş
              numaranızı bilen biri onun özetini de hesaplayabilir. Bunu istemiyorsanız başka bir şeyle ilişkilendirmediğiniz ayrı
              bir cüzdan kullanabilirsiniz.
            </p>
          </>
        ),
      },
      {
        id: "amac",
        title: "İşleme amaçları ve hukuki sebepler",
        body: (
          <>
          <p>
            Verilerinizi web paneli, Chrome eklentisi, Android uygulaması ve formlar üzerinden, kısmen otomatik yollarla
            elektronik ortamda toplarız.
          </p>
          <ul>
            <li>
              <strong>Hizmeti sunmak</strong> (hesap, koruma, fiyat takibi, ödeme, iade bildirimi): sözleşmenin kurulması ve
              ifası (KVKK m. 5/2-c).
            </li>
            <li>
              <strong>Kötüye kullanımı önlemek</strong> (aynı siparişin iki kez korunması, fiyat ve satın alma doğrulaması) ve
              <strong> güvenlik kayıtları</strong>: meşru menfaat (m. 5/2-f).
            </li>
            <li>
              <strong>Solana’ya yazılan kayıtlar</strong>: ödemenin yapılabilmesi için zorunlu; sözleşmenin ifası (m. 5/2-c).
            </li>
            <li>
              <strong>Bekleme listesi, geri bildirime cevap, sesli asistan ve bildirimler</strong>: talebiniz üzerine başlar. Hukuki dayanak sözleşmenin kurulması ve ifası (m. 5/2-c), geri bildirime cevap için ise meşru menfaattir (m. 5/2-f). İstediğiniz zaman bırakabilir ve verilerinizin silinmesini isteyebilirsiniz.
            </li>
            <li>
              <strong>Gölge mod verileri</strong>: hizmeti geliştirmek için düşüş oranlarını ölçmek; meşru menfaat (m. 5/2-f).
            </li>
          </ul>
          </>
        ),
      },
      {
        id: "aktarim",
        title: "Kimlere aktarıyoruz?",
        body: (
          <>
            <p>Verilerinizi satmayız ve reklam için paylaşmayız. Hizmeti çalıştırmak için şu sağlayıcıları kullanırız:</p>
            <ul>
              <li>
                <strong>Supabase:</strong> veritabanı, giriş ve sunucu fonksiyonları.
              </li>
              <li>
                <strong>Vercel:</strong> web sitesi, panel ve demo mağazanın barındırılması.
              </li>
              <li>
                <strong>Expo</strong> (ve teslim için Google Firebase Cloud Messaging): uygulama bildirimleri.
              </li>
              <li>
                <strong>ElevenLabs:</strong> yalnızca sesli asistanı başlatırsanız.
              </li>
              <li>
                <strong>Pollar:</strong> panel, Pollar’ın giriş bileşenini yükler; bu yüzden Pollar her panel ziyaretinde IP adresinizi görür. Google hesabınız ya da e-posta adresiniz yalnızca Pollar ile cüzdan oluşturursanız Pollar’a (ve seçerseniz Google’a) gider.
              </li>
              <li>
                <strong>Solana ağı ve RPC sağlayıcısı:</strong> cüzdan adresiniz, bakiye okumak ve işlem göndermek için.
              </li>
            </ul>
            <p>
              CoinGecko, Binance, BtcTurk, Firecrawl ve Google Gemini’ye yalnızca kur istekleri ya da herkese açık ürün sayfaları
              gider; kişisel veri gitmez.
            </p>
            <p>
              <strong>Yurt dışına aktarım:</strong> bu sağlayıcıların sunucuları Türkiye dışındadır; bu, KVKK 9. madde kapsamında yurt dışına aktarımdır. Her sağlayıcı için dayandığımız güvenceyi hukuki destekle netleştiriyoruz ve bu sayfaya ekleyeceğiz. Solana’ya yazılan kayıtlar, herkese açık bir ağda tutulduğu için bir karşı tarafa aktarılmaz; yukarıda anlatıldığı gibi herkes görebilir. Yasal bir zorunluluk
              olursa verileri yetkili kurumlarla paylaşabiliriz.
            </p>
          </>
        ),
      },
      {
        id: "sure",
        title: "Ne kadar süre saklıyoruz?",
        body: (
          <ul>
            <li>Hesap, e-posta, cüzdan bağlantısı ve alışveriş kayıtları: hesabınız açık olduğu sürece; talep ettiğinizde sileriz. Ödeme yapılmış korumaların kayıtları (tutar, işlem numarası, sipariş özeti) ödemenin kanıtı olarak saklanır; bir kopyası Solana’da da kalıcıdır.</li>
            <li>Bildirim anahtarı: uygulamada çıkış yaptığınızda silinir. Bu başarısız olursa ya da çıkış yapmadan uygulamayı silerseniz o telefona giden bir sonraki bildirim başarısız olduğunda ya da talep ettiğinizde silinir.</li>
            <li>Bekleme listesi e-postası: gerçek parayla ödemeler başladığında haber verene kadar ya da silinmesini talep edene kadar.</li>
            <li>Geri bildirim: mesaja cevap verene ve ondan ders çıkarana kadar; isterseniz sileriz.</li>
            <li>Solana’daki kayıtlar: kalıcıdır, silinemez (yukarıya bakın).</li>
            <li>
              Test aşamasında otomatik silme yok; silme isteklerini elle yaparız. Kalıcı sürümde saklama sürelerini bu sayfada
              yazacağız.
            </li>
          </ul>
        ),
      },
      {
        id: "haklar",
        title: "Haklarınız (KVKK m. 11)",
        body: (
          <>
            <p>Bize başvurarak şunları talep edebilirsiniz:</p>
            <ul>
              <li>kişisel verilerinizin işlenip işlenmediğini ve işlendiyse bilgisini öğrenmek;</li>
              <li>işlenme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenmek;</li>
              <li>yurt içinde ya da yurt dışında aktarıldığı kişileri bilmek;</li>
              <li>eksik ya da yanlışsa düzeltilmesini istemek;</li>
              <li>KVKK 7. maddedeki şartlarla silinmesini ya da yok edilmesini istemek;</li>
              <li>düzeltme ve silme işlemlerinin aktarıldığı kişilere bildirilmesini istemek;</li>
              <li>yalnızca otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuca itiraz etmek;</li>
              <li>kanuna aykırı işleme yüzünden zarara uğradıysanız zararın giderilmesini istemek.</li>
            </ul>
            <p>
              Başvurunuzu {mail} adresine gönderin. Kimliğinizi doğrulayabilmemiz için hesabınızdaki e-posta adresinden ya da cüzdan adresinizi
              belirterek yazın. Gerekirse cüzdanınızla bir mesaj imzalamanızı isteyebiliriz. En geç 30 gün içinde ücretsiz cevap
              veririz. Başvurunuz reddedilirse, cevabı yetersiz bulursanız ya da 30 gün içinde cevap alamazsanız cevabı öğrendiğiniz tarihten itibaren 30 gün ve her hâlde başvuru tarihinden itibaren 60 gün içinde Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsiniz.
            </p>
          </>
        ),
      },
      {
        id: "yas",
        title: "Yaş sınırı",
        body: <p>CashDiff 18 yaşından küçükler için değildir.</p>,
      },
      {
        id: "degisiklik",
        title: "Değişiklikler",
        body: (
          <p>
            Bu metni ürün değiştikçe güncelleriz; tarih en üstte yazar. Önemli bir değişiklikte uygulamada ya da sitede haber
            veririz. Hizmetin kuralları <Link href="/terms">Kullanım koşullarında</Link>.
          </p>
        ),
      },
    ],
  },
  en: {
    title: "Privacy notice",
    updated: PRIVACY_UPDATED.en,
    intro: (
      <>
        <p>
          This notice explains what personal data the CashDiff website, web dashboard, Chrome extension and Android app process,
          why, and how. It is our information notice under Article 10 of Türkiye’s Personal Data Protection Law No. 6698
          (KVKK).
        </p>
        <p>
          In short: <strong>we don’t ask for your name, address, phone number or ID number.</strong> To protect a purchase we
          keep the product, the price, the date and your payout wallet address. We don’t keep a real store’s order number, only a one-way hash of it. We don’t track you for advertising or analytics.
        </p>
      </>
    ),
    sections: [
      {
        id: "controller",
        title: "Data controller",
        body: (
          <p>
            The data controllers are CashDiff’s founders, Selim Suna and Barış Parlak, jointly. There is no company yet; we’ll update this notice
            when there is. You can reach us at {mail}.
          </p>
        ),
      },
      {
        id: "data",
        title: "What data we process",
        body: (
          <>
            <h3>Account</h3>
            <ul>
              <li>
                <strong>Android app:</strong> you sign in by signing a “Sign In With Solana” message with your wallet. Your
                account is tied to your wallet address; we don’t ask for an email. Supabase’s sign-in service checks the signature and keeps your wallet address as the account’s identity, with sign-in records (time, IP address, device). If you signed in to the app with an email code before it went wallet-first, that account and its email stay until you ask us to delete them.
              </li>
              <li>
                <strong>Web dashboard and Chrome extension:</strong> you sign in with a one-time code sent to your email. Your email address and sign-in records (time, IP address, device) are kept in Supabase’s sign-in service.
              </li>
              <li>
                <strong>Payout wallet address:</strong> the Solana address payouts are sent to. On the dashboard you can also
                create a wallet with Pollar using Google or email; Pollar then handles that sign-in.
              </li>
            </ul>

            <h3>Protected purchases</h3>
            <ul>
              <li>The product link and title, the store, the price you paid and the purchase date.</li>
              <li>
                <strong>Order number:</strong> sent only to check the request and to stop the same order being protected
                twice. The server turns it into a one-way hash (SHA-256); CashDiff’s protection records don’t keep the number itself. The demo store, which we run, keeps its own order numbers in plain text in its own records, like any shop.
              </li>
              <li>The price our agent saw on the product page, the protection’s status, payouts and transaction records.</li>
              <li>
                On the demo store: whether an order came through CashDiff and whether it was returned (matched by the order
                number’s hash). The demo store collects no name, address or email.
              </li>
              <li>
                <strong>The extension’s “shadow mode”:</strong> if you choose to log a purchase from an unsupported store, the
                product link and title, the price you paid, the page price, category, seller and date. We use these to measure
                price drops; no payout is made.
              </li>
            </ul>

            <h3>Notifications</h3>
            <ul>
              <li>
                If you allow notifications in the app, your phone’s notification token (Expo push token). When we make a payout,
                we send the amount and the difference in a notification. The “tracking started” notice is created locally
                on your phone. The extension also shows a Chrome notification in your browser when a payout is made, built from your own payout records.
              </li>
            </ul>

            <h3>Waitlist and feedback</h3>
            <ul>
              <li>If you join the waitlist, your email address.</li>
              <li>For feedback and store pilot inquiries, we record your message, topic, language and, if you want a reply, email address. Please leave out customer details and order numbers.</li>
            </ul>

            <h3>Voice assistant (Ask CashDiff)</h3>
            <ul>
              <li>
                If you start the voice assistant on the dashboard, your microphone audio goes straight from your browser to
                ElevenLabs. So it can answer, a summary of at most 20 of your purchases is sent too: product title, date,
                status, the price you paid and the lowest price, the drop, the payout and the end date. No link, wallet address, email or order hash is sent. ElevenLabs may keep the call’s transcript and audio for a period set in our ElevenLabs settings.
              </li>
            </ul>

            <h3>On your device, and cookies</h3>
            <ul>
              <li>
                The <code>lang</code> cookie: your language choice, for 1 year. We use no ad or analytics cookies.
              </li>
              <li>
                Your session: in your browser’s local storage, the extension’s <code>chrome.storage</code>, or the app’s device
                storage. On the dashboard, which wallet you last used and whether you shared your sign-in with the extension, plus Pollar’s session key once it loads. In the app, your notification token and your wallet connection (address and the wallet’s authorization). In the extension, which payouts it has already shown you.
              </li>
              <li>
                The demo store: a 30-day <code>aff</code> cookie if you arrive through a CashDiff link, and a language cookie.
              </li>
            </ul>

            <h3>Logs</h3>
            <ul>
              <li>
                Our hosting providers (Vercel, Supabase) keep technical logs such as IP addresses for each request. If
                something fails, the error message can end up in those logs.
              </li>
              <li>
                The price agent’s logs are kept on the team’s computer: store, product link, price, protection and transaction IDs. They
                contain no wallet address or email.
              </li>
            </ul>

            <h3>What we don’t collect</h3>
            <ul>
              <li>Your name, address, phone number, Turkish ID number or card details.</li>
              <li>
                Your browsing history. The extension only runs by itself on the demo store’s order pages; it reads another page
                only when you open the extension on that tab. The app doesn’t read other apps’ notifications.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "onchain",
        title: "Records on Solana are public and can’t be deleted",
        body: (
          <>
            <p>
              When protection starts and when a payout is made, this is written to Solana (currently devnet): your payout wallet
              address, a hash of the product link, a hash of the order number, the purchase price our agent read on the product page, the start and end dates,
              the status and the payout amount.
            </p>
            <p>
              Blockchain records are visible to everyone and can’t be changed; we can’t delete them either. The product hash
              can be matched against the public product list, so anyone can see which product a wallet protected and at what
              price. Someone who knows your order number can also compute its hash. If you don’t want that, use a separate
              wallet you don’t link to anything else.
            </p>
          </>
        ),
      },
      {
        id: "purposes",
        title: "Why we process it, and the legal bases",
        body: (
          <>
          <p>
            We collect your data electronically, partly by automated means, through the dashboard, the Chrome extension, the
            Android app and our forms.
          </p>
          <ul>
            <li>
              <strong>Running the service</strong> (account, protection, price tracking, payouts, payout notifications):
              performance of a contract (KVKK Art. 5(2)(c)).
            </li>
            <li>
              <strong>Preventing abuse</strong> (the same order protected twice, price and purchase checks) and{" "}
              <strong>security logs</strong>: legitimate interest (Art. 5(2)(f)).
            </li>
            <li>
              <strong>Records written to Solana</strong>: needed to make the payout; performance of a contract (Art. 5(2)(c)).
            </li>
            <li>
              <strong>The waitlist, replies to feedback, the voice assistant and notifications</strong>: start only at your request: performance of a contract (Art. 5(2)(c)), and legitimate interest (Art. 5(2)(f)) for feedback replies. You can stop at any time and ask us to delete it.
            </li>
            <li>
              <strong>Shadow-mode data</strong>: measuring drop rates to improve the service; legitimate interest (Art.
              5(2)(f)).
            </li>
          </ul>
          </>
        ),
      },
      {
        id: "sharing",
        title: "Who we share it with",
        body: (
          <>
            <p>We don’t sell your data or share it for advertising. We use these providers to run the service:</p>
            <ul>
              <li>
                <strong>Supabase:</strong> database, sign-in and server functions.
              </li>
              <li>
                <strong>Vercel:</strong> hosting for the website, web dashboard and demo store.
              </li>
              <li>
                <strong>Expo</strong> (and Google Firebase Cloud Messaging for delivery): app notifications.
              </li>
              <li>
                <strong>ElevenLabs:</strong> only if you start the voice assistant.
              </li>
              <li>
                <strong>Pollar:</strong> the dashboard loads Pollar’s sign-in component, so Pollar sees your IP address on each dashboard visit. Your Google account or email goes to Pollar (and to Google, if you choose it) only if you create a wallet with it.
              </li>
              <li>
                <strong>The Solana network and RPC provider:</strong> your wallet address, to read balances and send
                transactions.
              </li>
            </ul>
            <p>
              CoinGecko, Binance, BtcTurk, Firecrawl and Google Gemini only get rate requests or public product pages; no
              personal data goes to them.
            </p>
            <p>
              <strong>Transfers abroad:</strong> these providers’ servers are outside Türkiye; this is a transfer abroad under Article 9 of the KVKK. We are working out, with legal help, the safeguard we rely on for each provider, and will add it to this page. Records written to Solana don’t go to one counterparty: they sit on a public network that anyone can read, as described above. If the law requires it, we may
              share data with the authorities.
            </p>
          </>
        ),
      },
      {
        id: "retention",
        title: "How long we keep it",
        body: (
          <ul>
            <li>Account, email, wallet link and purchase records: while your account is open; we delete them when you ask. Records of protections that paid out (amount, transaction ID, order hash) are kept as proof of payment; a copy is also permanent on Solana.</li>
            <li>The notification token: deleted when you sign out in the app. If that fails, or you uninstall without signing out, it’s deleted the next time a notification to that phone fails, or when you ask.</li>
            <li>Waitlist email: until we tell you real-money payouts are available, or until you ask us to delete it.</li>
            <li>Feedback: until we’ve replied and learned from it; we delete it if you ask.</li>
            <li>Records on Solana: permanent, can’t be deleted (see above).</li>
            <li>
              In the test phase there is no automatic deletion; we handle deletion requests by hand. We’ll set out retention
              periods on this page for the full release.
            </li>
          </ul>
        ),
      },
      {
        id: "rights",
        title: "Your rights (KVKK Art. 11)",
        body: (
          <>
            <p>You can ask us to:</p>
            <ul>
              <li>tell you whether we process your personal data, and give you information about it;</li>
              <li>tell you why we process it and whether it is used for that purpose;</li>
              <li>tell you who it is shared with, in Türkiye or abroad;</li>
              <li>correct it if it is incomplete or wrong;</li>
              <li>delete or destroy it, under the conditions in Article 7 of the KVKK;</li>
              <li>tell the people it was shared with about a correction or deletion;</li>
              <li>object to an outcome against you that comes only from automated analysis;</li>
              <li>compensate you if you were harmed by unlawful processing.</li>
            </ul>
            <p>
              Write to {mail}. To help us verify your identity, write from your account’s email address or give your wallet address; we
              may ask you to sign a message with your wallet. We answer free of charge within 30 days at the latest. If we reject your request, you find our answer inadequate, or we don’t answer within 30 days, you can complain to the Personal Data Protection Board (KVK Kurulu) within 30 days of learning our answer, and in any case within 60 days of your application.
            </p>
          </>
        ),
      },
      {
        id: "age",
        title: "Age limit",
        body: <p>CashDiff isn’t meant for anyone under 18.</p>,
      },
      {
        id: "changes",
        title: "Changes",
        body: (
          <p>
            We update this notice as the product changes; the date is at the top. For an important change we’ll tell you in
            the app or on the site. The service rules are in the <Link href="/terms">terms of use</Link>.
          </p>
        ),
      },
    ],
  },
};
