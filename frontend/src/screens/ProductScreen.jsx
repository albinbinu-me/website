import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetProductDetailsQuery,
  useCreateReviewMutation,
} from '../slices/productsApiSlice';
import { addToCart } from '../slices/cartSlice';
import Rating from '../components/Rating';
import Loader from '../components/Loader';
import Message from '../components/Message';
import Meta from '../components/Meta';
import { content } from '../content/site';
import { buildProductWhatsAppUrl, formatInrPrice } from '../utils/currency';

const ProductScreen = () => {
  const { id: productId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const {
    data: product,
    isLoading,
    refetch,
    error,
  } = useGetProductDetailsQuery(productId);

  const { userInfo } = useSelector((state) => state.auth);
  const [createReview, { isLoading: loadingProductReview }] =
    useCreateReviewMutation();

  const addToCartHandler = () => {
    dispatch(addToCart({ ...product, qty }));
    navigate('/cart');
  };

  const submitReviewHandler = async (e) => {
    e.preventDefault();
    try {
      await createReview({
        productId,
        rating,
        comment,
      }).unwrap();
      refetch();
      setRating(0);
      setComment('');
      toast.success('Review created successfully');
    } catch (err) {
      toast.error(err?.data?.message || err.error);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-[#f7f4ec] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Loader />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#f7f4ec] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link to="/" className="mb-4 inline-flex rounded-full border border-[#d6cfc1] bg-white px-4 py-2 text-xs font-semibold">
            Go Back
          </Link>
          <Message variant="danger">{error?.data?.message || error.error}</Message>
        </div>
      </div>
    );
  }

  const isInStock = product.countInStock > 0;
  const hasDiscount =
    typeof product.mrp === 'number' && product.mrp > product.price && product.price > 0;
  const discountPercent = hasDiscount
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;
  const youSave = hasDiscount ? product.mrp - product.price : 0;
  const whatsappUrl = buildProductWhatsAppUrl(product.name, product._id);

  return (
    <div className="bg-[#f7f4ec] py-8 sm:py-12">
      <Meta title={product.name} description={product.description} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#6b655b]">
          <Link to="/" className="hover:text-[#a44a1d]">
            Home
          </Link>
          <span>/</span>
          <Link to="/products" className="hover:text-[#a44a1d]">
            Products
          </Link>
          <span>/</span>
          <Link
            to={
              product.categorySlug
                ? `/products?category=${product.categorySlug}`
                : `/search/${encodeURIComponent(product.category)}`
            }
            className="hover:text-[#a44a1d]"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#1e1b16]">{product.name}</span>
        </nav>

        {/* Main Gallery + Purchase Column */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#eae5d9] bg-[#f1ecdf] shadow-xs">
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a44a1d]">
                  {product.category}
                </span>
                <span className="text-[#d6cfc1]">/</span>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                    isInStock
                      ? 'bg-[#343d32]/10 text-[#343d32]'
                      : 'bg-[#efe9db] text-[#6b655b]'
                  }`}
                >
                  {isInStock ? 'In Stock' : 'Out Of Stock'}
                </span>
              </div>

              <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1e1b16] sm:text-4xl">
                {product.name}
              </h1>

              <p className="mt-1.5 text-xs font-medium text-[#6b655b]">
                {product.brand}
                {product.subCategory ? ` · ${product.subCategory}` : ''}
              </p>

              <div className="mt-3">
                <Rating value={product.rating} text={`${product.numReviews} reviews`} />
              </div>
            </div>

            {/* Price Card */}
            <div className="rounded-2xl border border-[#eae5d9] bg-white p-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-serif text-3xl font-semibold text-[#1e1b16]">
                  {formatInrPrice(product.price)}
                </span>
                {hasDiscount ? (
                  <>
                    <span className="text-base text-[#8c8478] line-through">
                      {formatInrPrice(product.mrp)}
                    </span>
                    <span className="rounded-full bg-[#a44a1d]/10 px-2.5 py-0.5 text-xs font-bold text-[#a44a1d]">
                      {discountPercent}% OFF · Save {formatInrPrice(youSave)}
                    </span>
                  </>
                ) : null}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#6b655b]">
                {product.description}
              </p>

              {isInStock ? (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 rounded-full border border-[#d6cfc1] bg-[#f7f4ec] px-3 py-1.5">
                    <label htmlFor="qty-select" className="text-xs font-semibold text-[#6b655b]">
                      Qty
                    </label>
                    <select
                      id="qty-select"
                      value={qty}
                      onChange={(e) => setQty(Number(e.target.value))}
                      className="bg-transparent text-xs font-bold text-[#1e1b16] focus:outline-none"
                    >
                      {[...Array(Math.min(product.countInStock, 15)).keys()].map((x) => (
                        <option key={x + 1} value={x + 1}>
                          {x + 1}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={addToCartHandler}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#8b3c15]"
                  >
                    Add To Cart
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center rounded-full border border-[#1e1b16]/25 px-5 text-xs font-semibold text-[#1e1b16] hover:border-[#1e1b16] hover:bg-[#f7f4ec]"
                  >
                    WhatsApp
                  </a>
                </div>
              ) : (
                <div className="mt-5">
                  <button
                    type="button"
                    disabled
                    className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#efe9db] text-xs font-semibold text-[#6b655b]"
                  >
                    Out Of Stock
                  </button>
                </div>
              )}
            </div>

            {/* Delivery & Showroom Box */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-2xl border border-[#eae5d9] bg-white p-4">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#a44a1d]" />
                <div>
                  <p className="text-xs font-bold text-[#1e1b16]">
                    {content.productDetail.deliveryBoxHeading}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6b655b]">
                    {content.productDetail.deliveryBoxBody}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-[#eae5d9] bg-white p-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#343d32]" />
                <div>
                  <p className="text-xs font-bold text-[#1e1b16]">
                    {content.contact.addressLine1}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6b655b]">
                    {content.contact.hoursValue}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Specifications & Showroom Assurance */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-[#eae5d9] bg-white p-6 lg:col-span-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#a44a1d]">
              Specifications &amp; Finish
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-[#1e1b16]">
              Product Details
            </h2>
            <dl className="mt-5 divide-y divide-[#f1ecdf] text-xs">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#6b655b]">Department</dt>
                <dd className="font-semibold text-[#1e1b16]">{product.category}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="font-semibold text-[#6b655b]">Brand / Craft House</dt>
                <dd className="font-semibold text-[#1e1b16]">{product.brand}</dd>
              </div>
              {(product.specs || []).map((spec) => (
                <div key={spec.label} className="flex justify-between gap-4 py-2.5">
                  <dt className="font-semibold text-[#6b655b]">{spec.label}</dt>
                  <dd className="text-right font-semibold text-[#1e1b16]">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-4 rounded-3xl border border-[#eae5d9] bg-[#efe9db] p-6 lg:col-span-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#343d32]" />
              <div>
                <h3 className="text-sm font-bold text-[#1e1b16]">Showroom Verified Quality</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6b655b]">
                  {content.productDetail.showroomNote}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-[#e2dbcc] pt-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#a44a1d]" />
              <div>
                <h3 className="text-sm font-bold text-[#1e1b16]">
                  {content.productDetail.warrantyHeading}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6b655b]">
                  7-day unopened showroom exchange at Kottoli or 48-hour transit damage replacement cover.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <section className="mt-12 rounded-3xl border border-[#eae5d9] bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-serif text-2xl font-medium text-[#1e1b16]">Reviews</h2>
              {product.reviews.length === 0 ? (
                <div className="mt-4">
                  <Message>No Reviews yet — be the first customer to share feedback.</Message>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#f1ecdf]">
                  {product.reviews.map((review) => (
                    <div key={review._id} className="py-4">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm text-[#1e1b16]">{review.name}</strong>
                        <span className="text-xs text-[#6b655b]">
                          {review.createdAt?.substring(0, 10)}
                        </span>
                      </div>
                      <div className="mt-1">
                        <Rating value={review.rating} />
                      </div>
                      <p className="mt-2 text-sm text-[#1e1b16]">{review.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#eae5d9] bg-[#f7f4ec] p-5">
                <h3 className="font-serif text-xl font-medium text-[#1e1b16]">
                  Write a Customer Review
                </h3>
                {loadingProductReview && <Loader />}

                {userInfo ? (
                  <form onSubmit={submitReviewHandler} className="mt-4 space-y-4">
                    <div>
                      <label htmlFor="rating" className="mb-1 block text-xs font-semibold text-[#1e1b16]">
                        Rating
                      </label>
                      <select
                        id="rating"
                        required
                        value={rating}
                        onChange={(e) => setRating(e.target.value)}
                        className="h-10 w-full rounded-xl border border-[#e2dbcc] bg-white px-3 text-xs text-[#1e1b16]"
                      >
                        <option value="">Select...</option>
                        <option value="1">1 - Poor</option>
                        <option value="2">2 - Fair</option>
                        <option value="3">3 - Good</option>
                        <option value="4">4 - Very Good</option>
                        <option value="5">5 - Excellent</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="comment" className="mb-1 block text-xs font-semibold text-[#1e1b16]">
                        Comment
                      </label>
                      <textarea
                        id="comment"
                        rows="3"
                        required
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share finish quality, size fit, or delivery notes..."
                        className="w-full rounded-xl border border-[#e2dbcc] bg-white p-3 text-xs text-[#1e1b16]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loadingProductReview}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-[#a44a1d] px-6 text-xs font-semibold text-white hover:bg-[#8b3c15] disabled:opacity-50"
                    >
                      Submit
                    </button>
                  </form>
                ) : (
                  <p className="mt-3 text-xs text-[#6b655b]">
                    Please{' '}
                    <Link to="/login" className="font-semibold text-[#a44a1d] underline">
                      sign in
                    </Link>{' '}
                    to write a customer review.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ProductScreen;
