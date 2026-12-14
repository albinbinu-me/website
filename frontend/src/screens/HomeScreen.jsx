import React from 'react';
import { useParams } from 'react-router-dom';
import { useGetProductsQuery } from '../slices/productsApiSlice';
import Loader from '../components/Loader';
import Message from '../components/Message';
import Meta from '../components/Meta';
import HeroSlider from '../components/home/HeroSlider';
import CategorySection from '../components/home/CategorySection';
import FeaturedProductsSection from '../components/home/FeaturedProductsSection';
import OffersSection from '../components/home/OffersSection';
import ShowroomSection from '../components/home/ShowroomSection';
import CatalogScreen from './CatalogScreen';
import { content } from '../content/site';

const HomeScreen = () => {
  const { pageNumber, keyword } = useParams();
  const { data, isLoading, error } = useGetProductsQuery({
    keyword,
    pageNumber: pageNumber || 1,
    pageSize: keyword || pageNumber ? 12 : 8,
  });

  // Search or paginated browsing uses the Mall of Decor catalog layout
  if (keyword || pageNumber) {
    return <CatalogScreen />;
  }

  return (
    <>
      <Meta
        title={content.seo.defaultTitle}
        description={content.seo.defaultDescription}
      />
      <HeroSlider />
      <CategorySection />
      {isLoading ? (
        <div className="bg-[#efe9db] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Loader />
          </div>
        </div>
      ) : error ? (
        <div className="bg-[#efe9db] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Message variant="danger">
              {error?.data?.message || error.error}
            </Message>
          </div>
        </div>
      ) : (
        <FeaturedProductsSection products={data?.products || []} />
      )}
      <OffersSection />
      <ShowroomSection />
    </>
  );
};

export default HomeScreen;
