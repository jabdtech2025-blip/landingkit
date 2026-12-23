import { b, type Template } from './templateKit'

/** Template berbahasa Inggris (v9): teks sistem halaman otomatis English lewat content.lang = 'en' */
export const enTemplates: Template[] = [
  {
    id: 'en-agency',
    category: 'english',
    name: 'Agency / Services (English)',
    description: 'For agencies, consultants, and freelancers serving international clients.',
    content: {
      lang: 'en',
      theme: { primary: '#4f46e5', font: 'Plus Jakarta Sans', radius: 'xl', mode: 'light' },
      seo: { title: 'Web Design Studio — Websites that win clients', description: 'Fast, polished websites that turn visitors into customers.', whatsapp: '6281234567890' },
      blocks: [
        b('navbar', { brand: 'Your Studio', cta: 'Book a call', ctaLink: 'wa', links: [{ label: 'Services', link: '#fitur' }, { label: 'Work', link: '#galeri' }, { label: 'Pricing', link: '#harga' }, { label: 'FAQ', link: '#faq' }] }),
        b('hero', { badge: 'Free consultation', title: 'Websites that\nbring you customers', subtitle: 'We help small businesses and service brands look credible online — live in 7 working days.', cta: 'Book a free call', ctaLink: 'wa', cta2: 'See pricing', cta2Link: '#harga', layout: 'split', ctaNote: 'No upfront payment · Cancel anytime' }),
        { ...b('stats', { items: [{ value: '120+', label: 'Happy clients' }, { value: '7 days', label: 'Average delivery' }, { value: '4.9/5', label: 'Client rating' }, { value: '24h', label: 'Reply time' }] }), style: { bg: 'primary' } },
        b('features', { title: 'What you get', subtitle: 'Everything a business website needs, without the hassle.', items: [
          { icon: 'rocket', title: 'Fast & lightweight', text: 'Loads in seconds, even on weak connections.' },
          { icon: 'phone', title: 'Mobile-ready', text: 'Looks great on every screen size.' },
          { icon: 'trending', title: 'SEO-ready', text: 'A structure that is easy to find on Google.' },
          { icon: 'shield', title: 'Secure', text: 'Free SSL and regular backups.' },
          { icon: 'smile', title: 'Easy to edit', text: 'Change text and images yourself, no coding.' },
          { icon: 'users', title: 'Ongoing support', text: 'We stay with you after launch.' },
        ] }),
        b('steps', { title: 'How it works', subtitle: 'Three simple steps.', items: [
          { icon: 'messagecircle', title: 'Discovery call', text: 'Tell us about your business and goals.' },
          { icon: 'pencil', title: 'Design & build', text: 'We design, write, and build your site.' },
          { icon: 'rocket', title: 'Launch', text: 'Go live and start collecting leads.' },
        ] }),
        b('pricing', { title: 'Pricing', subtitle: 'One-time fee, no hidden costs.', items: [
          { name: 'Starter', price: '$290', period: '', features: 'One-page landing site\n.com domain for 1 year\nContact form & WhatsApp', cta: 'Choose Starter', link: 'wa', highlight: 'no' },
          { name: 'Business', price: '$690', period: '', features: 'Up to 5 pages\nDomain + hosting for 1 year\nBasic SEO\n3 revision rounds', cta: 'Choose Business', link: 'wa', highlight: 'yes' },
          { name: 'Custom', price: 'Let’s talk', period: '', features: 'Custom web apps\nPayment integration\nAdmin dashboard', cta: 'Get a quote', link: '#form', highlight: 'no' },
        ] }),
        { ...b('testimonials', { title: 'What clients say', items: [
          { quote: 'Orders from the website doubled in the first month.', name: 'Sarah', role: 'Bakery owner', avatar: '' },
          { quote: 'Fast, clear communication and a beautiful result.', name: 'David', role: 'Tax consultant', avatar: '' },
          { quote: 'I can finally update prices myself without calling a developer.', name: 'Maya', role: 'Catering business', avatar: '' },
        ] }), style: { bg: 'muted', anim: 'up' } },
        b('faq', { title: 'Frequently asked questions', items: [
          { q: 'How long does it take?', a: 'About 7 working days once we have your content.' },
          { q: 'Can I pay in installments?', a: 'Yes — 50% upfront and the rest when the site goes live.' },
          { q: 'I don’t have photos or copy. Can you help?', a: 'Yes, we write the copy and source suitable photos for you.' },
        ] }),
        b('form', { title: 'Get a free consultation', text: 'Tell us what you need — we reply within one business day.', button: 'Send', formFields: [
          { label: 'Name', type: 'text', options: '', required: 'yes' },
          { label: 'Email', type: 'email', options: '', required: 'yes' },
          { label: 'Project details', type: 'textarea', options: '', required: 'no' },
        ] }),
        b('footer', { brand: 'Your Studio', text: 'Remote-first · Based in Indonesia', email: 'hello@yourstudio.com' }),
      ],
    },
  },
  {
    id: 'en-shop',
    category: 'english',
    name: 'Online Shop (English)',
    description: 'Product catalog with cart and WhatsApp checkout, for international buyers.',
    content: {
      lang: 'en',
      theme: { primary: '#b45309', font: 'DM Sans', radius: 'lg', mode: 'light' },
      seo: { title: 'Artisan Coffee — Fresh roasted beans', description: 'Single-origin Indonesian coffee, roasted to order and shipped fresh.', whatsapp: '6281234567890' },
      cart: { enabled: true, methods: 'Bank transfer, PayPal, Wise', shipping: 'wa', askAddress: 'yes' },
      blocks: [
        b('navbar', { brand: 'Artisan Coffee', cta: 'Shop now', ctaLink: '#produk', links: [{ label: 'Shop', link: '#produk' }, { label: 'Our story', link: '#tentang' }, { label: 'FAQ', link: '#faq' }] }),
        b('hero', { badge: 'Free shipping over $50', title: 'Single-origin coffee,\nroasted to order', subtitle: 'From Gayo, Toraja, and Kintamani farms — roasted the day we ship it.', cta: 'Shop the beans', ctaLink: '#produk', layout: 'split' }),
        b('products', { title: 'Our coffee', items: [
          { name: 'Gayo Arabica 250g', price: '$14', desc: 'Notes of chocolate, spice, and citrus.', image: '', badge: 'Bestseller' },
          { name: 'Toraja Kalosi 250g', price: '$15', desc: 'Earthy, full-bodied, low acidity.', image: '', badge: '' },
          { name: 'Kintamani Bali 250g', price: '$15', desc: 'Bright and fruity with a clean finish.', image: '', badge: 'New' },
        ] }),
        b('about', { title: 'Our story', text: 'We work directly with smallholder farmers across Indonesia and pay above fair-trade prices. Every batch is roasted in small lots for peak freshness.' }),
        b('testimonials', { title: 'Loved by coffee drinkers', items: [
          { quote: 'The freshest beans I’ve ever ordered online.', name: 'Emma', role: 'Melbourne', avatar: '' },
          { quote: 'Gayo is now my everyday cup. Fast shipping too!', name: 'Lucas', role: 'Singapore', avatar: '' },
        ] }),
        b('faq', { title: 'FAQ', items: [
          { q: 'Do you ship internationally?', a: 'Yes, we ship worldwide. Shipping is calculated via WhatsApp after you order.' },
          { q: 'Whole beans or ground?', a: 'Whole beans by default — add a note at checkout if you want them ground.' },
        ] }),
        b('footer', { brand: 'Artisan Coffee', text: 'Roasted in Bali, Indonesia', instagram: '@artisancoffee' }),
      ],
    },
  },
  {
    id: 'en-event',
    category: 'english',
    name: 'Event / Webinar (English)',
    description: 'Registration page for webinars, workshops, and conferences.',
    content: {
      lang: 'en',
      theme: { primary: '#0f766e', font: 'Inter', radius: 'xl', mode: 'dark' },
      seo: { title: 'Growth Summit 2026 — Free online event', description: 'Two days of practical sessions on marketing, sales, and growth.', whatsapp: '' },
      blocks: [
        b('navbar', { brand: 'Growth Summit', cta: 'Register', ctaLink: '#form', links: [{ label: 'Agenda', link: '#langkah' }, { label: 'Speakers', link: '#tim' }, { label: 'FAQ', link: '#faq' }] }),
        b('hero', { badge: 'Free · Online', title: 'Growth Summit 2026', subtitle: 'Two days of practical sessions on marketing, sales, and growth — from founders who have done it.', cta: 'Save my seat', ctaLink: '#form', layout: 'center' }),
        b('countdown', { title: 'Registration closes in', until: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 16).replace('T', ' '), cta: 'Register now', link: '#form' }),
        b('steps', { title: 'Agenda', items: [
          { icon: 'calendar', title: 'Day 1 — Marketing', text: 'Positioning, content that sells, and paid ads on a small budget.' },
          { icon: 'calendar', title: 'Day 2 — Sales & growth', text: 'Closing deals on WhatsApp, retention, and scaling your team.' },
        ] }),
        b('team', { title: 'Speakers', items: [
          { name: 'Speaker Name', role: 'Founder, Company', bio: 'Short bio of the speaker.', image: '' },
          { name: 'Speaker Name', role: 'Head of Growth, Company', bio: 'Short bio of the speaker.', image: '' },
          { name: 'Speaker Name', role: 'CEO, Company', bio: 'Short bio of the speaker.', image: '' },
        ] }),
        b('faq', { title: 'FAQ', items: [
          { q: 'Is it really free?', a: 'Yes. Recordings are available to registered attendees for 7 days.' },
          { q: 'Will I get a certificate?', a: 'Yes, an e-certificate is sent after the event.' },
        ] }),
        b('form', { title: 'Register for free', text: 'We’ll email you the link before the event.', button: 'Register', formFields: [
          { label: 'Full name', type: 'text', options: '', required: 'yes' },
          { label: 'Email', type: 'email', options: '', required: 'yes' },
          { label: 'Company', type: 'text', options: '', required: 'no' },
        ] }),
        b('footer', { brand: 'Growth Summit' }),
      ],
    },
  },
]
