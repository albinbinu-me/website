import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Check } from 'lucide-react';
import { addToCart } from '../slices/cartSlice';
import { content } from '../content/site';
import { buildProductWhatsAppUrl, formatInrPrice } from '../utils/currency';
import Rating from './Rating';

const Product = ({ product, variant = 'catalog' }) => {
  const dispatch = useDispatch();
  const [justAdded, setJustAdded] = useState(false);

  const isInStock = product.countInStock > 0;
  const hasDiscount =
    typeof product.mrp === 'number' && product.mrp > product.price && product.price > 0;
  const discountPercent = hasDiscount
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;

  const statusTag = !isInStock
    ? content.productCard.soldOutBadge
    : discountPercent > 0
      ? `${discountPercent}% OFF`
      : product.category;

  const whatsappUrl = buildProductWhatsAppUrl(product.name, product._id);

  const handleQuickAdd = () => {
    if (!isInStock) return;
    dispatch(addToCart({ ...product, qty: 1 }));
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#eae5d9] bg-white p-3.5 transition-all duration-300 hover:-translate-y-1 hover:border-[#d6cfc1] hover:shadow-[0_16px_38px_-14px_rgba(30,27,22,0.14)]">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-[#f1ecdf]">
        <Link to={`/product/${product._id}`} className="block h-full w-full">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col pt-3.5">
        <p
          className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
            !isInStock ? 'text-[#6b655b]' : 'text-[#a44a1d]'
          }`}
        >
          {statusTag}
        </p>

        <Link to={`/product/${product._id}`} className="mt-1.5 block">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[#1e1b16] transition-colors group-hover:text-[#a44a1d]">
            {product.name}
          </h3>
        </Link>

        <div className="mt-1.5">
          <Rating value={product.rating} text={`${product.numReviews} reviews`} />
        </div>

        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-sm font-bold text-[#1e1b16]">
            {formatInrPrice(product.price)}
          </span>
          {hasDiscount ? (
            <span className="text-xs text-[#8c8478] line-through">
              {formatInrPrice(product.mrp)}
            </span>
          ) : null}
        </div>

        <div className="mt-4 flex items-center gap-2 pt-1">
          {isInStock ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white transition-colors ${
                variant === 'home'
                  ? 'bg-[#1e1b16] hover:bg-[#343d32]'
                  : 'bg-[#a44a1d] hover:bg-[#8d3e17]'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{content.productCard.addedToCartLabel}</span>
                </>
              ) : (
                <span>{content.productCard.addToCartLabel}</span>
              )}
            </button>
          ) : (
            <Link
              to={`/product/${product._id}`}
              className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-[#efe9db] px-3 text-xs font-semibold text-[#6b655b]"
            >
              Out of Stock
            </Link>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center rounded-full border border-[#d6cfc1] px-3.5 text-xs font-medium text-[#1e1b16] transition-colors hover:border-[#1e1b16] hover:bg-[#f7f4ec]"
          >
            {content.footer.whatsappDirectCta}
          </a>
        </div>
      </div>
    </article>
  );
};

export default Product;
