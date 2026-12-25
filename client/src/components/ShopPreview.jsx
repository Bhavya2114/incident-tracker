const PRODUCTS = [
  { name: 'Keyboard', price: '₹1,499' },
  { name: 'Mouse', price: '₹699' },
  { name: 'Headphones', price: '₹2,199' },
];

// A pretend shop, to show how each problem looks to a customer.
export default function ShopPreview({ websiteStatus = 'unknown' }) {
  return (
    <div className="shop">
      <div className="shop-bar">demo-shop.example</div>
      <div className="shop-page">
        <ShopContent status={websiteStatus} />
      </div>
    </div>
  );
}

function ShopContent({ status }) {
  if (status === 'down') {
    return (
      <div className="shop-message">
        <strong>Error 500</strong>
        <span>Products could not be loaded. Please try again later.</span>
      </div>
    );
  }

  if (status === 'unknown') {
    return (
      <div className="shop-message">
        <strong>This site can’t be reached</strong>
        <span>The service is not responding.</span>
      </div>
    );
  }

  const slow = status === 'slow';
  return (
    <>
      {slow && <p className="shop-warning">Loading slowly… this page took 9 seconds</p>}
      <ul className="shop-products">
        {PRODUCTS.map(({ name, price }) => (
          <li key={name} className={slow ? 'loading' : undefined}>
            <strong>{name}</strong>
            <span>{price}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
