// Reads a purchase from an order confirmation page. Classic script (content scripts can't be
// ES modules): it defines globalThis.CashDiffOrder, used by content.js and the tests.
//
// Sources, in order: the data-cashdiff-* attributes the demo store renders, then schema.org Order
// JSON-LD (what real stores could publish). Only the order number, product URL, price, currency and
// time are read: no names, addresses or anything else on the page (KVKK).
(function () {
  function fromAttributes(doc) {
    const el = doc.querySelector('[data-cashdiff-order]');
    if (!el) return null;
    const d = el.dataset;
    return {
      orderNo: d.cashdiffOrder,
      productUrl: d.cashdiffProductUrl,
      priceKurus: Number(d.cashdiffPriceKurus),
      currency: d.cashdiffCurrency || 'TRY',
      orderedAt: d.cashdiffOrderedAt,
    };
  }

  // "2400.00" → 240000, with integer math only.
  function kurusFromSchemaPrice(price) {
    const m = String(price).match(/^(\d+)(?:\.(\d{1,2}))?$/);
    return m ? Number(m[1]) * 100 + Number((m[2] || '0').padEnd(2, '0')) : NaN;
  }

  function fromJsonLd(doc) {
    for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
      let data;
      try {
        data = JSON.parse(script.textContent);
      } catch {
        continue;
      }
      for (const node of [].concat(data['@graph'] || data)) {
        if (node?.['@type'] !== 'Order') continue;
        const offer = [].concat(node.acceptedOffer || [])[0];
        if (!offer) continue;
        return {
          orderNo: node.orderNumber,
          productUrl: offer.itemOffered?.url,
          priceKurus: kurusFromSchemaPrice(offer.price),
          currency: offer.priceCurrency || 'TRY',
          orderedAt: node.orderDate,
        };
      }
    }
    return null;
  }

  function valid(o) {
    return (
      !!o &&
      typeof o.orderNo === 'string' && /^[A-Za-z0-9._-]{1,100}$/.test(o.orderNo) &&
      typeof o.productUrl === 'string' && /^https?:\/\//.test(o.productUrl) &&
      Number.isSafeInteger(o.priceKurus) && o.priceKurus > 0 &&
      o.currency === 'TRY' &&
      typeof o.orderedAt === 'string' && !Number.isNaN(Date.parse(o.orderedAt))
    );
  }

  /** The purchase on this page, or null if it isn't a readable order confirmation. */
  function readOrder(doc) {
    for (const source of [fromAttributes, fromJsonLd]) {
      const o = source(doc);
      if (valid(o)) return o;
    }
    return null;
  }

  globalThis.CashDiffOrder = { readOrder, kurusFromSchemaPrice };
})();
