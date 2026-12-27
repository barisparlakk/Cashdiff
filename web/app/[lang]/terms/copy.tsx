// /terms text in Turkish and English. Keep it to what the product really does (docs/PRODUCT.md,
// docs/INTERFACES.md); change both languages together.
import Link from "@/app/SiteLink";
import type { Lang } from "../../i18n-copy";
import { CONTACT_EMAIL, UPDATED } from "../../legal/contact";
import type { LegalCopy } from "../../legal/LegalPage";

const mail = (
  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
);

export const termsCopy: Record<Lang, LegalCopy> = {
  tr: {
    title: "Kullanım koşulları",
    updated: UPDATED.tr,
    intro: (
      <p>
        Bu koşullar CashDiff’in web sitesi, web paneli, Chrome eklentisi ve Android uygulaması için geçerlidir. CashDiff’i
        kullanarak bu koşulları kabul etmiş olursunuz. Kişisel verilerinizi nasıl işlediğimiz{" "}
        <Link href="/privacy">Gizlilik ve KVKK aydınlatma metninde</Link> yazıyor.
      </p>
    ),
    sections: [
      {
        id: "kim",
        title: "CashDiff’i kim işletiyor?",
        body: (
          <p>
            CashDiff’i kurucuları Selim Suna ve Barış Parlak birlikte işletiyor. Henüz bir şirket kurulmadı; kurulduğunda bu sayfayı
            güncelleriz. Bize {mail} adresinden ulaşabilirsiniz.
          </p>
        ),
      },
      {
        id: "test",
        title: "CashDiff şu an bir test sürümü",
        body: (
          <>
            <p>
              CashDiff şu an <strong>Solana devnet</strong> üzerinde, <strong>test USDC</strong> ile çalışıyor. Test USDC’nin
              parasal değeri yoktur, gerçek USDC’ye ya da liraya çevrilemez. CashDiff’ten gerçek para kazanmazsınız ve gerçek
              para ödemezsiniz.
            </p>
            <p>
              Test sürümü olduğu için hizmet kesilebilir, değişebilir ya da sıfırlanabilir. Devnet’teki kayıtlar ve bakiyeler
              silinebilir. Gerçek parayla çalışan bir sürüme geçmeden önce bu koşulları yeniden yazar ve size haber veririz.
            </p>
          </>
        ),
      },
      {
        id: "nasil",
        title: "Koruma nasıl çalışır?",
        body: (
          <>
            <ul>
              <li>
                Desteklenen bir mağazadan aldığınız ürünü CashDiff’e eklersiniz (eklenti, uygulamadan paylaşma ya da ürün bağlantısı).
                Şu an desteklenen mağazalar Vatan, MediaMarkt ve CashDiff demo mağazasıdır. Yalnızca son 7 gün içinde yaptığınız alışverişler eklenebilir. Demo mağazada yalnızca CashDiff bağlantısıyla yapılan ve iade edilmemiş siparişler korunur.
              </li>
              <li>
                Fiyat ajanımız ürün sayfasını kendisi okur ve koruma kaydını kendi gördüğü fiyatla imzalar. Girdiğiniz fiyat ile sayfadaki güncel fiyat arasındaki fark yaklaşık %2’yi aşarsa kayıt reddedilir. Koruma, ajanın gördüğü fiyatla açılır.
              </li>
              <li>
                Koruma, kaydın açıldığı andan itibaren 30 gün sürer. Bu sürede fiyat düşer ve en az 24 saat düşük kalırsa (ajan düşük fiyatı en az 24 saat
                arayla iki kez görürse), aradaki fark ödeme anındaki kurla test USDC’ye çevrilip cüzdanınıza gönderilir. Devnet demosunda bu süre 20 saniyedir. Güncel süreyi havuz sayfasında görebilirsiniz. Alışveriş başına tek ödeme yapılır: ilk geçerli düşüşte ödenir, sonraki daha büyük düşüşler ödenmez.
              </li>
              <li>Alışveriş başına ödenebilecek bir üst sınır vardır (şu an 5 test USDC). Ödeme bu sınırı geçmez.</li>
              <li>
                Ödemeler, Solana üzerindeki CashDiff programının ortak havuzundan yapılır. Havuzda yeterli rezerv yoksa yeni
                koruma açılmayabilir.
              </li>
            </ul>
            <p>
              Güncel kurallar ve sınırlar <Link href="/pool">Havuz</Link> sayfasında, doğrudan Solana’dan okunarak gösterilir.
            </p>
          </>
        ),
      },
      {
        id: "garanti",
        title: "Ödeme garantisi yok",
        body: (
          <p>
            CashDiff bir sigorta ürünü ya da mağaza iadesi değildir. Bir ödemenin yapılacağını garanti etmeyiz. Mağaza sayfası
            okunamazsa, fiyat gereken süre boyunca düşük kalmazsa, havuz yetersizse ya da bir hata olursa ödeme yapılmayabilir.
            Mağazanın sunduğu fiyat farkı ve ürün iadesi haklarınız aynen geçerlidir; CashDiff bunların yerine geçmez.
          </p>
        ),
      },
      {
        id: "kurallar",
        title: "Sizden beklediklerimiz",
        body: (
          <ul>
            <li>Yalnızca gerçekten satın aldığınız ürünleri ekleyin ve ödediğiniz fiyatı doğru girin.</li>
            <li>Ürünü iade ederseniz ya da sipariş iptal olursa korumayı kullanmayın. Demo mağazada iade süresi içinde iade edilen siparişlerde ajanımız ödeme yapmaz.</li>
            <li>Aynı alışverişi birden fazla kez ya da birden fazla hesapla eklemeyin.</li>
            <li>Hizmeti, ajanı, programı ya da havuzu kötüye kullanmayın, otomatik araçlarla zorlamayın.</li>
          </ul>
        ),
      },
      {
        id: "cuzdan",
        title: "Cüzdanınız sizin sorumluluğunuzda",
        body: (
          <p>
            CashDiff cüzdanınızı tutmaz ve özel anahtarınızı hiçbir zaman görmez. Ödeme, alışverişi eklediğiniz anda kayıtlı olan cüzdana gider; cüzdanı sonradan değiştirmek mevcut korumaları etkilemez. Pollar ile oluşturduğunuz bir cüzdanın anahtarını Pollar tutar ve Pollar’ın koşulları geçerlidir. Adresin
            doğruluğu, cüzdanınızın güvenliği ve imzaladığınız mesajlar sizin sorumluluğunuzdadır. Solana üzerindeki işlemler geri
            alınamaz; yanlış adrese giden bir ödemeyi geri getiremeyiz.
          </p>
        ),
      },
      {
        id: "tavsiye",
        title: "Yatırım tavsiyesi değildir",
        body: (
          <p>
            CashDiff’in gösterdiği kurlar ve “Ödemenizin bugünkü değeri nedir?” gibi hesaplar yalnızca bilgi içindir. Ödeme kuru CoinGecko’dan gelir ve Binance ile BtcTurk’le karşılaştırılır (CoinGecko okunamazsa bu borsaların ortancası kullanılır); uygulamadaki piyasa grafikleri de CoinGecko’dan gelir; ikisi de gecikmeli ya da hatalı olabilir. Hiçbiri yatırım, finans ya da vergi tavsiyesi değildir.
          </p>
        ),
      },
      {
        id: "ucuncu",
        title: "Başka hizmetler",
        body: (
          <p>
            CashDiff; Solana, cüzdan uygulamaları, mağazalar, CoinGecko ve barındırma hizmetleri gibi başkalarının
            hizmetlerine dayanır. Onların kesintilerinden ya da kendi koşullarından sorumlu değiliz. CashDiff mağazalarla ortak
            değildir; mağaza adları yalnızca hangi sitelerin desteklendiğini söylemek için kullanılır.
          </p>
        ),
      },
      {
        id: "sorumluluk",
        title: "Sorumluluğun sınırı",
        body: (
          <p>
            Hizmet olduğu gibi sunulur. Yasanın izin verdiği ölçüde, CashDiff’i kullanmanızdan ya da kullanamamanızdan doğan dolaylı
            zararlardan sorumlu değiliz. Tüketici olarak yasadan doğan haklarınız saklıdır.
          </p>
        ),
      },
      {
        id: "degisiklik",
        title: "Değişiklikler ve sona erme",
        body: (
          <p>
            Bu koşulları değiştirebiliriz; değişiklik bu sayfada tarihle yayımlanır. Önemli bir değişiklikte uygulamada ya da
            sitede haber veririz. Koşullara aykırı kullanımda bir hesabı kapatabilir ya da bir koruma için ödeme yapmayı durdurabiliriz. Siz de istediğiniz zaman
            CashDiff’i kullanmayı bırakabilir ve verilerinizin silinmesini isteyebilirsiniz.
          </p>
        ),
      },
      {
        id: "hukuk",
        title: "Geçerli hukuk",
        body: (
          <p>
            Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Önce {mail} adresinden bize yazın; çözemezsek tüketici hakem
            heyetleri ve tüketici mahkemeleri dahil yasal yollar açıktır.
          </p>
        ),
      },
    ],
  },
  en: {
    title: "Terms of use",
    updated: UPDATED.en,
    intro: (
      <p>
        These terms apply to the CashDiff website, web dashboard, Chrome extension and Android app. By using CashDiff you
        agree to them. How we handle your personal data is in the <Link href="/privacy">privacy notice</Link>.
      </p>
    ),
    sections: [
      {
        id: "who",
        title: "Who runs CashDiff",
        body: (
          <p>
            CashDiff is run by its two founders, Selim Suna and Barış Parlak. There is no company yet; we’ll update this page when there
            is. You can reach us at {mail}.
          </p>
        ),
      },
      {
        id: "test",
        title: "CashDiff is a test version",
        body: (
          <>
            <p>
              CashDiff currently runs on <strong>Solana devnet</strong> with <strong>test USDC</strong>. Test USDC has no
              monetary value and can’t be turned into real USDC or lira. You don’t earn or pay real money with CashDiff.
            </p>
            <p>
              Because it’s a test version, the service can stop, change or be reset, and devnet records and balances can be
              wiped. Before we move to a version with real money, we’ll rewrite these terms and tell you.
            </p>
          </>
        ),
      },
      {
        id: "how",
        title: "How protection works",
        body: (
          <>
            <ul>
              <li>
                You add a product you bought from a supported store (with the extension, by sharing from the app, or with a
                product link). Supported stores are currently Vatan, MediaMarkt and the CashDiff demo store. Only purchases from the last 7 days can be added. On the demo store, only orders placed through CashDiff’s link and not returned can be protected.
              </li>
              <li>
                Our price agent reads the product page itself and signs the protection with the price it saw. If your price differs from the page’s current price by more than about 2%, the request is rejected. Protection opens at the agent’s price.
              </li>
              <li>
                Protection lasts 30 days from when it opens. If the price drops and stays down for at least 24 hours (the agent sees the lower
                price twice, at least 24 hours apart), the difference is converted to test USDC at the payout rate and sent
                to your wallet. The devnet demo uses a 20-second interval; the live value is on the Pool page. Each purchase pays out once, on the first drop that holds; later, bigger drops aren’t paid.
              </li>
              <li>There is a cap per purchase (currently 5 test USDC). A payout never exceeds it.</li>
              <li>
                Payouts come from the shared pool of the CashDiff program on Solana. If the pool’s reserves are too low, new
                protections may not open.
              </li>
            </ul>
            <p>
              The current rules and limits are on the <Link href="/pool">Pool</Link> page, read live from Solana.
            </p>
          </>
        ),
      },
      {
        id: "no-guarantee",
        title: "No guaranteed payout",
        body: (
          <p>
            CashDiff isn’t insurance or a store refund. We don’t guarantee that a payout will happen. It may not, for example
            if the store page can’t be read, the price doesn’t stay down for the required time, the pool is short, or something fails.
            The store’s own price-match and return rights still apply; CashDiff doesn’t replace them.
          </p>
        ),
      },
      {
        id: "rules",
        title: "What we expect from you",
        body: (
          <ul>
            <li>Only add products you really bought, and enter the price you paid correctly.</li>
            <li>If you return the product or the order is cancelled, don’t use the protection. For demo-store orders returned within the store’s return window, our agent won’t pay out.</li>
            <li>Don’t add the same purchase more than once or from several accounts.</li>
            <li>Don’t abuse or overload the service, the agent, the program or the pool, including with automated tools.</li>
          </ul>
        ),
      },
      {
        id: "wallet",
        title: "Your wallet is your responsibility",
        body: (
          <p>
            CashDiff doesn’t hold your wallet and never sees your private key. Payouts go to the wallet saved when you added the purchase; changing it later doesn’t affect existing protections. If you create a wallet with Pollar, Pollar holds its key and its terms apply.
            You are responsible for checking the address, keeping your wallet secure and reviewing what you sign. Transactions on Solana can’t
            be reversed, so we can’t recover a payout sent to a wrong address.
          </p>
        ),
      },
      {
        id: "no-advice",
        title: "Not investment advice",
        body: (
          <p>
            The rates CashDiff shows and figures like “what your payout is worth today” are for information only. The payout rate comes from CoinGecko and is checked against Binance and BtcTurk (their median is used when CoinGecko can’t be read); the app’s market charts come from CoinGecko too. Either can be delayed or wrong. None of it is investment, financial or tax advice.
          </p>
        ),
      },
      {
        id: "others",
        title: "Other services",
        body: (
          <p>
            CashDiff relies on services run by others, such as Solana, wallet apps, the stores, CoinGecko and hosting
            providers. We aren’t responsible for their outages or their own terms. CashDiff isn’t affiliated with the stores;
            their names are used only to say which sites are supported.
          </p>
        ),
      },
      {
        id: "liability",
        title: "Limits of liability",
        body: (
          <p>
            The service is provided as is. As far as the law allows, we aren’t liable for indirect losses from using or not
            being able to use CashDiff. Your statutory rights as a consumer are not affected.
          </p>
        ),
      },
      {
        id: "changes",
        title: "Changes and termination",
        body: (
          <p>
            We may change these terms; changes are published on this page with a date. For an important change we’ll tell you
            in the app or on the site. If you violate these terms, we may close your account or stop payouts for a protected purchase. You can stop using
            CashDiff at any time and ask us to delete your data.
          </p>
        ),
      },
      {
        id: "law",
        title: "Governing law",
        body: (
          <p>
            These terms are governed by the laws of the Republic of Türkiye. Write to us at {mail} first; if we can’t sort it
            out, legal routes, including consumer arbitration committees and consumer courts, are open to you.
          </p>
        ),
      },
    ],
  },
};
