import { PropsWithChildren } from 'react';

import Footer from '@components/Footer';
import Header from '@components/Header';

import { defaultLayout, defaultLayoutContainer } from './DefaultLayout.css';
import LazyBackToTopButton from './LazyBackToTopButton';

const DefaultLayout = ({ children }: PropsWithChildren) => {
  return (
    <div className={defaultLayoutContainer}>
      <Header />
      <div className={defaultLayout}>
        {children}
        <Footer />
        <LazyBackToTopButton />
      </div>
    </div>
  );
};

export default DefaultLayout;
