import { b, foot, img, inDays, nav, sample, sampleReviews, styled, theme, type Template } from './templateKit'

/** Template berbahasa Inggris: teks sistem halaman otomatis English lewat content.lang = 'en' */
export const enTemplates: Template[] = [
  {
    id: 'en-agency', category: 'english', name: 'Agency / Services (English)',
    description: 'Polished and confident: services, selected work, process, pricing, free consultation.',
    keywords: 'english agency studio consultant freelancer services international',
    content: {
      lang: 'en',
      theme: theme({
        primary: '#2563eb', font: 'Inter', headingFont: 'Bricolage Grotesque', radius: 'xl', scale: 'md', headingWeight: '800', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'bordered', spacing: 'airy', anim: 'up', pattern: 'glow',
        colors: { bg: '#ffffff', surface: '#f5f7fb', text: '#0b1220', muted: '#5b6477', border: '#e3e8f1', accent: '#f97316' },
      }),
      seo: { title: 'Northwind Studio — Websites that win clients', description: 'Fast, polished websites and landing pages that turn visitors into customers.', whatsapp: '' },
      blocks: [
        nav('Northwind Studio', [{ label: 'Services', link: '#fitur' }, { label: 'Work', link: '#galeri' }, { label: 'Process', link: '#langkah' }, { label: 'Pricing', link: '#harga' }], 'Book a call', 'wa'),
        b('hero', { badge: 'Free 30-minute consultation', title: 'Websites that\nbring you customers', subtitle: 'We design and build fast, mobile-first websites for service businesses — so prospects understand you in seconds and reach out.', cta: 'Book a free call', ctaLink: 'wa', cta2: 'See our work', cta2Link: '#galeri', layout: 'split', image: img('1522071820081-009f0129c71c', 1400), imageRatio: '4/3', imageStyle: 'shadow', titleSize: 'lg', trust: 'Launch in 2–3 weeks · Unlimited revisions during design' }),
        b('features', { title: 'Services', subtitle: 'Everything you need to look credible online.', columns: '3', mobileColumns: '1', iconStyle: 'soft', align: 'left', items: [
          { icon: 'rocket', title: 'Landing pages', text: 'High-converting pages for campaigns and launches.' },
          { icon: 'globe', title: 'Business websites', text: 'Multi-page sites with your own domain and SEO basics.' },
          { icon: 'code', title: 'Web apps', text: 'Dashboards, booking, and internal tools.' },
        ] }),
        styled(b('gallery', { title: 'Selected work', columns: '3', ratio: '4/3', gap: 'md', zoom: 'yes', items: [
          { image: img('1460925895917-afdab827c52f', 1000), caption: 'Analytics dashboard' }, { image: img('1554118811-1e0d58224f24', 1000), caption: 'Café landing page' }, { image: img('1600596542815-ffad4c1539a9', 1000), caption: 'Real-estate website' },
        ] }), { bg: 'muted' }),
        b('steps', { title: 'How we work', subtitle: '', layout: 'horizontal', marker: 'number', items: [
          { icon: 'messagecircle', title: 'Discovery', text: 'We learn your goals and customers.' },
          { icon: 'paintbrush', title: 'Design', text: 'You review and refine the design.' },
          { icon: 'code', title: 'Build', text: 'Fast, accessible, and mobile-first.' },
          { icon: 'rocket', title: 'Launch & support', text: 'We stay with you after go-live.' },
        ] }),
        styled(b('pricing', { title: 'Pricing', subtitle: 'One-time project fees. Final quote after the discovery call.', badge: 'Most popular', note: 'Domain and hosting renewals are billed separately.', items: [
          { name: 'Landing Page', price: '$450', period: '', features: '1 page\nContact form & WhatsApp\nMobile-first design', cta: 'Get started', link: 'wa', highlight: 'no' },
          { name: 'Business Website', price: '$1,200', period: '', features: 'Up to 6 pages\nDomain & hosting for 1 year\nSEO basics & analytics', cta: 'Get started', link: 'wa', highlight: 'yes' },
          { name: 'Custom Web App', price: 'Let’s talk', period: '', features: 'Requirements workshop\nUser roles & dashboards\nOngoing support', cta: 'Book a call', link: 'wa', highlight: 'no' },
        ] }), { bg: 'muted' }),
        sample(b('stats', { title: '', subtitle: '', look: 'band', columns: '4', valueSize: 'lg', items: [
          { value: '—', label: 'projects shipped (add real data)' }, { value: '—', label: 'happy clients (add real data)' }, { value: '2–3 wks', label: 'typical launch' }, { value: '24h', label: 'reply time' },
        ] })),
        sampleReviews('What clients say', [
          { quote: 'Leads doubled in the first month after the new site went live.', name: 'Sarah', role: 'Bakery owner' },
          { quote: 'Clear process, great communication, beautiful result.', name: 'James', role: 'Tax consultant' },
          { quote: 'I can finally update prices myself.', name: 'Aisha', role: 'Caterer' },
        ]),
        b('faq', { title: 'FAQ', layout: 'two', openFirst: 'no', items: [
          { q: 'How long does a project take?', a: 'Landing pages take about one week; business websites two to three weeks.' },
          { q: 'Can I edit the site myself?', a: 'Yes. We hand over a simple editor and a short walkthrough.' },
          { q: 'Do you offer payment plans?', a: 'Yes — 50% to start and 50% at launch.' },
          { q: 'Do you work with international clients?', a: 'Yes. We work remotely across time zones.' },
        ] }),
        b('form', { title: 'Tell us about your project', text: 'We reply within one business day.', layout: 'card', button: 'Send', success: 'Thanks! We’ll be in touch shortly.', afterSubmit: 'message', formFields: [
          { label: 'Name', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Email', type: 'email', options: '', required: 'yes', width: 'half' },
          { label: 'Project type', type: 'select', options: 'Landing page\nBusiness website\nWeb app\nNot sure yet', required: 'yes', width: 'full' },
          { label: 'Message', type: 'textarea', options: '', required: 'no', width: 'full' },
        ] }),
        foot('Northwind Studio', 'Websites that win clients.', { instagram: '@northwindstudio' }),
      ],
    },
  },
  {
    id: 'en-shop', category: 'english', name: 'Product Shop (English)',
    description: 'Warm and crafted: product catalog with images, brand story, reviews, shipping FAQ.',
    keywords: 'english shop store products handmade export catalog',
    content: {
      lang: 'en',
      theme: theme({
        primary: '#92400e', font: 'DM Sans', headingFont: 'Fraunces', radius: 'lg', scale: 'lg', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'pill', style: 'solid', size: 'md', shadow: false, uppercase: false }, card: 'flat', spacing: 'airy', anim: 'up',
        colors: { bg: '#fdf9f4', surface: '#f5ece0', text: '#2a1b10', muted: '#7a6655', border: '#eadfce', accent: '#15803d' },
      }),
      seo: { title: 'Kriya Goods — Handmade Ceramics & Batik from Indonesia', description: 'Small-batch ceramics and batik made by Indonesian artisans. Shipping worldwide.', whatsapp: '' },
      blocks: [
        nav('Kriya Goods', [{ label: 'Shop', link: '#produk' }, { label: 'Our story', link: '#tentang' }, { label: 'FAQ', link: '#faq' }], 'Order on WhatsApp', 'wa', { announce: 'Free shipping on orders over $80', announceStyle: 'primary' }),
        b('hero', { badge: 'Handmade in Indonesia', title: 'Everyday objects,\nmade by hand', subtitle: 'Small-batch ceramics and batik crafted by artisans in Java — made to be used, loved, and passed on.', cta: 'Shop the collection', ctaLink: '#produk', cta2: 'Our story', cta2Link: '#tentang', layout: 'split', image: img('1597696929736-6d13bed8e6a8', 1400), imageRatio: '4/3', imageStyle: 'plain', titleSize: 'lg' }),
        b('products', { title: 'The collection', subtitle: 'Each piece is unique — slight variations are part of the charm.', button: 'Order', columns: '4', mobileColumns: '2', imageRatio: '1/1', align: 'left', buttonStyle: 'outline', buttonIcon: 'yes', items: [
          { image: img('1605117012605-b68dedd4accc', 800), badge: 'Bestseller', name: 'Stoneware Mug', price: '$24', oldPrice: '', desc: 'Glazed by hand, 300 ml.', link: '' },
          { image: img('1615640325967-af4cfa4c0c6a', 800), badge: '', name: 'Bowl Set of 3', price: '$58', oldPrice: '', desc: 'Nesting bowls in earthy tones.', link: '' },
          { image: img('1761516659497-8478e39d2b26', 800), badge: 'New', name: 'Batik Scarf', price: '$42', oldPrice: '', desc: 'Hand-drawn batik tulis on cotton.', link: '' },
          { image: img('1761516659766-c092d4b1209d', 800), badge: '', name: 'Indigo Batik Cloth', price: '$65', oldPrice: '', desc: 'Natural indigo dye, 2 m.', link: '' },
        ] }),
        styled(b('about', { eyebrow: 'Our story', title: 'Made slowly, by people we know', text: 'We work directly with a handful of family workshops in Central Java. Every purchase supports fair wages and keeps traditional crafts alive.', bullets: 'Fair pay for every artisan\nPlastic-free packaging\nShipped worldwide with tracking', image: img('1771523350533-a831d1f703a7', 1200), layout: 'split', imageRatio: '4/3', imageStyle: 'rounded', valign: 'center', reverse: 'yes', cta: '', ctaLink: '' }), { bg: 'muted' }),
        b('features', { title: '', subtitle: '', columns: '4', mobileColumns: '2', iconStyle: 'plain', align: 'center', items: [
          { icon: 'globe', title: 'Worldwide shipping', text: 'Tracked delivery in 7–14 days.' },
          { icon: 'leaf', title: 'Natural materials', text: 'Clay, cotton, and plant dyes.' },
          { icon: 'gift', title: 'Gift-ready', text: 'Wrapped with a handwritten note.' },
          { icon: 'recycle', title: 'Easy returns', text: 'Within 14 days of delivery.' },
        ] }),
        sampleReviews('Customer reviews', [
          { quote: 'The mug is even more beautiful in person. My morning coffee feels special.', name: 'Emma', role: 'Customer' },
          { quote: 'Arrived beautifully wrapped — perfect gift.', name: 'Lucas', role: 'Customer' },
          { quote: 'You can feel the craftsmanship.', name: 'Mei', role: 'Customer' },
        ]),
        b('faq', { title: 'FAQ', layout: 'two', openFirst: 'no', items: [
          { q: 'How do I order?', a: 'Tap “Order” on any product to continue on WhatsApp, or send us a message.' },
          { q: 'Do you ship internationally?', a: 'Yes, worldwide with tracking. Shipping is calculated at checkout.' },
          { q: 'Are the ceramics food-safe?', a: 'Yes. All glazes are lead-free and food-safe.' },
          { q: 'Can I order wholesale?', a: 'Yes — contact us for wholesale pricing.' },
        ] }),
        foot('Kriya Goods', 'Handmade ceramics & batik from Indonesia.', { instagram: '@kriyagoods' }),
      ],
    },
  },
  {
    id: 'en-event', category: 'english', name: 'Event / Conference (English)',
    description: 'Bold and energetic: speakers, agenda, tickets, countdown, venue, registration.',
    keywords: 'english event conference summit meetup workshop tickets',
    content: {
      lang: 'en',
      theme: theme({
        primary: '#14b8a6', font: 'Inter', headingFont: 'Space Grotesk', radius: 'lg', mode: 'dark', scale: 'md', headingWeight: '700', headingTracking: 'tight',
        button: { shape: 'rounded', style: 'solid', size: 'md', shadow: true, uppercase: false }, card: 'glass', spacing: 'normal', anim: 'up', pattern: 'grid',
        colors: { bg: '#081114', surface: '#0f1d21', text: '#ecfdf9', muted: '#8fb3ab', border: '#1b3035', accent: '#f59e0b' },
      }),
      seo: { title: 'Nusantara Digital Summit — Jakarta', description: 'A one-day summit for founders and makers building digital products in Southeast Asia.', whatsapp: '' },
      blocks: [
        nav('Nusantara Digital Summit', [{ label: 'Speakers', link: '#tim' }, { label: 'Agenda', link: '#acara' }, { label: 'Tickets', link: '#harga' }, { label: 'FAQ', link: '#faq' }], 'Get tickets', '#harga', { look: 'glass' }),
        styled(b('hero', { badge: 'Jakarta · One day · In person', title: 'Build what’s next\nfor Southeast Asia', subtitle: 'Talks, workshops, and real conversations with founders and makers shipping digital products across the region.', cta: 'Get your ticket', ctaLink: '#harga', cta2: 'See agenda', cta2Link: '#acara', layout: 'left', minHeight: 'screen', titleSize: 'xl' }),
          { bg: 'image', bgImage: img('1531058020387-3be344556be6'), overlay: '65', text: 'light' }),
        b('countdown', { title: 'Doors open in', text: '', until: inDays(45, '09:00').replace('T', ' '), look: 'boxes', showSeconds: 'yes', card: 'yes', cta: '', link: '' }),
        b('team', { title: 'Speakers', subtitle: '', columns: '3', mobileColumns: '1', photoStyle: 'rounded', look: 'card', items: [
          { image: img('1758691737568-a1572060ce5a', 800), name: 'Speaker Name', role: 'Founder, Company', bio: '[Add a short speaker bio]', link: '' },
          { image: img('1606836591695-4d58a73eba1e', 800), name: 'Speaker Name', role: 'Head of Product, Company', bio: '[Add a short speaker bio]', link: '' },
          { image: img('1573164574572-cb89e39749b4', 800), name: 'Speaker Name', role: 'Investor, Fund', bio: '[Add a short speaker bio]', link: '' },
        ] }),
        styled(b('eventinfo', { title: 'Agenda', subtitle: '', items: [
          { name: 'Registration & coffee', date: inDays(45, '08:30'), endTime: '09:00', place: 'Main hall', address: 'Venue name, Jakarta', map: '' },
          { name: 'Keynotes', date: inDays(45, '09:00'), endTime: '12:00', place: 'Main stage', address: '', map: '' },
          { name: 'Workshops & panels', date: inDays(45, '13:00'), endTime: '17:00', place: 'Rooms A–C', address: '', map: '' },
        ], showMap: 'yes', showCalendar: 'yes', layout: 'list' }), { bg: 'muted' }),
        b('pricing', { title: 'Tickets', subtitle: 'Includes lunch, coffee, and all sessions.', badge: 'Best value', note: '', items: [
          { name: 'Early bird', price: '$39', period: '', features: 'All talks & workshops\nLunch & coffee\nUntil 30 days before', cta: 'Register', link: '#form', highlight: 'yes' },
          { name: 'Regular', price: '$59', period: '', features: 'All talks & workshops\nLunch & coffee', cta: 'Register', link: '#form', highlight: 'no' },
          { name: 'Team (5)', price: '$249', period: '', features: 'Five passes\nReserved seating', cta: 'Register', link: '#form', highlight: 'no' },
        ] }),
        b('gallery', { title: 'Last year', columns: '3', ratio: '4/3', gap: 'sm', zoom: 'yes', items: [
          { image: img('1563841930606-67e2bce48b78', 900), caption: '' }, { image: img('1540575467063-178a50c2df87', 900), caption: '' }, { image: img('1529156069898-49953e39b3ac', 900), caption: '' },
        ] }),
        b('faq', { title: 'FAQ', layout: 'two', openFirst: 'no', items: [
          { q: 'Will sessions be recorded?', a: 'Yes. Ticket holders get recordings after the event.' },
          { q: 'Can I transfer my ticket?', a: 'Yes, up to one day before the event.' },
          { q: 'Is there a student discount?', a: 'Yes — message us with your student ID.' },
          { q: 'What language are the talks in?', a: 'Most sessions are in English; some workshops are in Bahasa Indonesia.' },
        ] }),
        b('form', { title: 'Register', text: 'We’ll send payment details and your ticket by email.', layout: 'card', button: 'Register', success: 'You’re in! Check your email for next steps.', afterSubmit: 'message', formFields: [
          { label: 'Full name', type: 'text', options: '', required: 'yes', width: 'half' },
          { label: 'Email', type: 'email', options: '', required: 'yes', width: 'half' },
          { label: 'Ticket', type: 'select', options: 'Early bird\nRegular\nTeam (5)', required: 'yes', width: 'half' },
          { label: 'Company', type: 'text', options: '', required: 'no', width: 'half' },
        ] }),
        foot('Nusantara Digital Summit', 'Build what’s next for Southeast Asia.', { instagram: '@nusantarasummit' }),
      ],
    },
  },
]
