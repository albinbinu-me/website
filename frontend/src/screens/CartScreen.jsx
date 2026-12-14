import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingBag, Trash2 } from 'lucide-react';
import Meta from '../components/Meta';
import { addToCart, removeFromCart } from '../slices/cartSlice';
import { content } from '../content/site';
import { buildWhatsAppUrl, formatInrPrice } from '../utils/currency';

const CartScreen = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { cartItems } = useSelector((state) => state.cart);

  const addToCartHandler = (product, qty) => {
    dispatch(addToCart({ ...product, qty }));
  };

  const removeFromCartHandler = (id) => {
    dispatch(removeFromCart(id));
  };

  const checkoutHandler = () => {
    navigate('/login?redirect=/shipping');
  };

  const itemCount = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const subtotalInr = cartItems.reduce((acc, item) => acc + item.qty * item.price, 0);
  const whatsappUrl = buildWhatsAppUrl(
    [
      'Hello Mall of Decor! I would like to order these items from my cart:',
      ...cartItems.map(
        (item, idx) =>
          `${idx + 1}. ${item.name} × ${item.qty} (${formatInrPrice(item.price * item.qty)})`
      ),
      `Subtotal: ${formatInrPrice(subtotalInr)}`,
    ].join('\n')
  );

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#eae5d9] bg-white px-6 py-16 text-center">
        <Meta title={`Shopping Cart | ${content.brand.name}`} />
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#efe9db] text-[#a44a1d]">
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-serif text-3xl font-medium text-[#1e1b16]">Shopping Cart</h1>
        <p className="mt-2 text-sm text-[#6b655b]">Your cart is empty.</p>
        <Link
          to="/products"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-[#a44a1d] px-7 text-xs font-semibold text-white hover:bg-[#8b3c15]"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Meta title={`Shopping Cart | ${content.brand.name}`} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#eae5d9] pb-5">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[#1e1b16] sm:text-4xl">
            Shopping Cart
          </h1>
          <p className="mt-1 text-xs text-[#6b655b]">
            {itemCount} {itemCount === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
        <Link to="/products" className="text-xs font-semibold text-[#a44a1d] hover:underline">
          Continue shopping →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cartItems.map((item) => (
            <article
              key={item._id}
              className="flex flex-col gap-4 rounded-2xl border border-[#eae5d9] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
            >
              <Link
                to={`/product/${item._id}`}
                className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl border border-[#eae5d9] bg-[#f1ecdf]"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#a44a1d]">
                  {item.category}
                </p>
                <Link
                  to={`/product/${item._id}`}
                  className="block text-sm font-semibold text-[#1e1b16] hover:text-[#a44a1d]"
                >
                  {item.name}
                </Link>
                <p className="text-xs font-bold text-[#1e1b16]">
                  {formatInrPrice(item.price)} each
                </p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  aria-label={`Quantity for ${item.name}`}
                  value={item.qty}
                  onChange={(e) => addToCartHandler(item, Number(e.target.value))}
                  className="h-10 rounded-xl border border-[#e2dbcc] bg-[#f7f4ec] px-3 text-xs font-semibold text-[#1e1b16]"
                >
                  {[...Array(Math.max(1, item.countInStock || 1)).keys()].map((x) => (
                    <option key={x + 1} value={x + 1}>
                      {x + 1}
                    </option>
                  ))}
                </select>

                <span className="min-w-[82px] text-right text-sm font-bold text-[#1e1b16]">
                  {formatInrPrice(item.qty * item.price)}
                </span>

                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeFromCartHandler(item._id)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#eae5d9] text-[#6b655b] transition-colors hover:border-[#a44a1d] hover:text-[#a44a1d]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="rounded-3xl border border-[#eae5d9] bg-white p-6">
            <h2 className="font-serif text-2xl font-medium text-[#1e1b16]">
              Subtotal ({itemCount}) items
            </h2>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#1e1b16]">
              {formatInrPrice(subtotalInr)}
            </p>
            <p className="mt-2 text-xs text-[#6b655b]">
              Free local delivery across Kozhikode · Shipping &amp; tax finalized at checkout.
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled={cartItems.length === 0}
                onClick={checkoutHandler}
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8b3c15] disabled:opacity-50"
              >
                Proceed To Checkout
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[#1e1b16]/25 px-6 text-xs font-semibold text-[#1e1b16] hover:border-[#1e1b16] hover:bg-[#f7f4ec]"
              >
                Order via WhatsApp
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CartScreen;
