import React from 'react';
import { Link } from 'react-router-dom';
import Product from '../Product';
import { content } from '../../content/site';

const FeaturedProductsSection = ({ products = [] }) => {
  const curated = products.filter((p) => p.countInStock > 0).slice(0, 4);

  return (
    <section className="bg-[#efe9db] py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1e1b16] sm:text-4xl">
            {content.home.featuredWeekHeading}
          </h2>
          <Link
            to="/products"
            className="text-xs font-semibold text-[#a44a1d] transition-colors hover:text-[#1e1b16]"
          >
            {content.home.featuredWeekViewAll}
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {curated.map((product) => (
            <Product key={product._id} product={product} variant="home" />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedProductsSection;
