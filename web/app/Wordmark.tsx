// The brand wordmark: lowercase "cashdıff" with a dotless ı whose dot is a small
// triangle that has "dropped" (docs/PRODUCT.md, "Brand"). Styled by .wordmark in globals.css.
export default function Wordmark() {
  return (
    <span className="wordmark" role="img" aria-label="CashDiff" translate="no">
      <span aria-hidden="true">
        cashd<span className="drop-i">ı</span>ff
      </span>
    </span>
  );
}
