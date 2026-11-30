export const SITE = 'BioTouch Pharma';
export const PAGES = {
  '': ['BioTouch Pharma – Glamorous Health Care | Online Pharmacy in Bangladesh', 'Order healthcare products from BioTouch Pharma, Thakurgaon. Cash on Delivery all over Bangladesh.'],
  shop: ['Shop all products | BioTouch Pharma', 'Browse BioTouch Pharma healthcare products. Search, filter and order with Cash on Delivery across Bangladesh.'],
  about: ['About BioTouch Pharma | Glamorous Health Care, Thakurgaon', 'BioTouch Pharma – Glamorous Health Care, Ejab Super Market, Gareya Road, Thakurgaon.'],
  contact: ['Contact BioTouch Pharma', 'Call, WhatsApp, email or visit BioTouch Pharma at Ejab Super Market, Gareya Road, Thakurgaon.'],
  faq: ['Frequently asked questions | BioTouch Pharma', 'Answers about ordering, delivery, payment and prescriptions at BioTouch Pharma.'],
  delivery: ['Delivery information | BioTouch Pharma', 'We deliver all over Bangladesh. Flat delivery charge and Cash on Delivery.'],
  returns: ['Return & Refund Policy | BioTouch Pharma', 'How to report a wrong or damaged item and how returns and refunds are handled.'],
  privacy: ['Privacy Policy | BioTouch Pharma', 'What information BioTouch Pharma collects at checkout and how it is used.'],
  terms: ['Terms & Conditions | BioTouch Pharma', 'Terms for ordering from BioTouch Pharma.'],
  safety: ['Product safety information | BioTouch Pharma', 'Medicine safety checks and advice from BioTouch Pharma.'],
  track: ['Track your order | BioTouch Pharma', 'Check the status of your BioTouch Pharma order.'],
  cart: ['Your cart | BioTouch Pharma', 'Review the items in your cart.'],
  checkout: ['Checkout | BioTouch Pharma', 'Enter your delivery details and place your Cash on Delivery order.']
};
export const NOINDEX = new Set(['cart', 'checkout', 'track']);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function seoBlock({ title, desc, url, image, type = 'website', noindex = false, ld = null }) {
  return `<!--SEO_START--><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
${noindex ? '<meta name="robots" content="noindex,follow">' : ''}
<meta property="og:site_name" content="${SITE}"><meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}">${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
${ld ? `<script type="application/ld+json" id="ld-page">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}<!--SEO_END-->`;
}
