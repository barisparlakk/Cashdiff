// The brand wordmark: lowercase "cashdıff" with a dotless ı whose dot is a small triangle that
// has "dropped" (docs/PRODUCT.md, "Brand"). Styled by .mark in styles/base.css; --tri colours
// the triangle.
export default function Wordmark() {
  return (
    <span className="mark" role="img" aria-label="CashDiff" translate="no">
      <span aria-hidden="true">
        cashd<i>ı</i>ff
      </span>
    </span>
  );
}
