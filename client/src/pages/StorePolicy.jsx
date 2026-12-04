import { Link } from 'react-router-dom';
import { companyName } from '../utils/branding';
import { dashcamSetupMessage, fuelSensorSetupMessage } from '../utils/productDelivery';

const policies = {
  shipping: {
    title: 'Shipping and delivery',
    sections: [
      ['GPS devices', 'GPS trackers and GPS-enabled dashcams ship free.'],
      ['Fuel sensors', fuelSensorSetupMessage],
      ['Dashcams', dashcamSetupMessage],
      ['Other products', 'Contact our team before payment to confirm delivery availability, shipping charges, and expected dispatch for your address.'],
      ['Shipment tracking', 'When tracking details are available, you can find them under My Orders in your account. Contact our team with your order number for help with a shipment.'],
    ],
  },
  returns: {
    title: 'Returns and refunds',
    sections: [
      ['Request help with an order', 'Contact our team with your order number and the reason for your request. We can check the product’s warranty and the available return, replacement, or refund options.'],
      ['Refund status', 'For payments made through Razorpay, our team can check the payment and refund status using your order number. Keep your original order confirmation for reference.'],
    ],
  },
  privacy: {
    title: 'Privacy',
    sections: [
      ['Account and delivery details', 'We use your mobile number to send sign-in codes. We use your name, phone number, and delivery address to manage your account, fulfill orders, and provide support. If you request a callback, we use the number you supplied to contact you.'],
      ['Payments and shipments', 'Razorpay processes checkout payments. Our shop keeps order details and payment references for order management. Delivery details are used to arrange shipment.'],
      ['Browser storage and ad measurement', 'The shop uses a sign-in cookie and browser storage for shopping and checkout. When ad measurement is configured, you can choose whether to allow Google and Meta measurement using the footer settings. Purchase events use the order reference, amount, and currency.'],
      ['Privacy requests', 'Contact us if you have a question about your information or want help correcting or removing your account details.'],
    ],
  },
};

export default function StorePolicy({ type }) {
  const { title, sections } = policies[type];
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-gray-600">{companyName}</p>
      <div className="mt-7 space-y-6 rounded-2xl border border-brand-200 bg-white p-5 shadow-sm sm:p-8">
        {sections.map(([heading, text]) => (
          <section key={heading}>
            <h2 className="font-bold">{heading}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-700">{text}</p>
          </section>
        ))}
        <section>
          <h2 className="font-bold">Contact our team</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-700">
            <a href="mailto:sales@advaitteleservices.com" className="break-all underline">sales@advaitteleservices.com</a>
            {' or '}<a href="tel:+918282982829" className="whitespace-nowrap underline">+91 82829 82829</a>
          </p>
          <Link to="/account" className="mt-3 inline-block text-sm font-semibold text-brand-700 underline">My Orders</Link>
        </section>
      </div>
    </article>
  );
}
