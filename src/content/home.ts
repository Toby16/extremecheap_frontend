import type { CryptoInfo, DeliveryInfo, WhyCheap } from '@/types/api';

export const TRENDING_SEARCHES = [
  'Galaxy S26',
  'iPhone',
  'MacBook',
  'PlayStation',
  'Xbox',
];

export const DELIVERY: DeliveryInfo = {
  headline: 'Free delivery on every order',
  subtext: 'Arrives in 2 to 5 business days. No shipping fees on any order.',
};

export const CRYPTO: CryptoInfo = {
  headline: 'Pay with crypto. Pay less.',
  subtext:
    'We buy and sell using cryptocurrency, which keeps our costs low. We pass the savings on to you.',
  points: [
    {
      title: 'No banking intermediaries',
      text: 'Fewer middlemen between you and your gadget.',
    },
    {
      title: 'Fewer conversion charges',
      text: 'Less money lost to currency exchange fees.',
    },
    {
      title: 'Simple international payments',
      text: 'The same easy checkout wherever you are.',
    },
    {
      title: 'Savings passed on to you',
      text: 'Lower costs for us mean lower prices for you.',
    },
  ],
  steps: [
    {
      title: 'Choose your gadget',
      text: 'Browse phones, laptops and consoles.',
    },
    {
      title: 'Pay with crypto',
      text: 'Send BTC, ETH, USDT or USDC to your order payment address.',
    },
    {
      title: 'Get it delivered free',
      text: 'Follow your order. It arrives in 2 to 5 business days.',
    },
  ],
  accepted_assets: ['BTC', 'ETH', 'USDT', 'USDC', 'TRX'],
};

// Every claim here must be something the business can prove. No invented figures.
export const WHY_CHEAP: WhyCheap = {
  headline: 'Why are our prices so low?',
  subtext: 'We buy in bulk directly from our Chinese supplier. No middlemen.',
  typical: {
    label: 'In a typical supply chain',
    steps: ['Manufacturer', 'Distributor', 'Wholesaler', 'Retailer', 'You'],
  },
  ours: {
    label: 'At gadget website',
    steps: ['Our supplier', 'Extreme Cheap', 'You'],
  },
  benefits: [
    {
      title: 'Bulk buying power',
      text: 'We buy large quantities at a time, which lowers the cost of every device.',
    },
    {
      title: 'Direct from the source',
      text: 'We work directly with our supplier, so fewer companies take a cut along the way.',
    },
    {
      title: 'Savings passed on to you',
      text: 'What we save on buying, we pass on to you in lower prices.',
    },
  ],
};
