import React from 'react';
import { Link } from 'react-router-dom';

const CheckoutSteps = ({ step1, step2, step3, step4 }) => {
  const steps = [
    { label: 'Sign In', to: '/login', active: step1 },
    { label: 'Shipping', to: '/shipping', active: step2 },
    { label: 'Payment', to: '/payment', active: step3 },
    { label: 'Place Order', to: '/placeorder', active: step4 },
  ];

  return (
    <nav className="mb-8 flex flex-wrap items-center justify-center gap-2 sm:gap-4">
      {steps.map((step, idx) => (
        <React.Fragment key={step.label}>
          {step.active ? (
            <Link
              to={step.to}
              className="rounded-full bg-[#1e1b16] px-4 py-1.5 text-xs font-semibold text-white"
            >
              {idx + 1}. {step.label}
            </Link>
          ) : (
            <span className="rounded-full border border-[#eae5d9] bg-white px-4 py-1.5 text-xs font-medium text-[#8c8478]">
              {idx + 1}. {step.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};

export default CheckoutSteps;
