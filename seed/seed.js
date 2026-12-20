require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { calculateTotals } = require('../utils/pricing');

const sampleProducts = [
  // Electronics (4)
  {
    name: 'AeroPulse Wireless ANC Headphones',
    description:
      'Immerse yourself in studio-grade acoustic clarity with hybrid active noise cancellation, 40-hour battery life, plush memory-foam ear cushions, and instant multipoint Bluetooth 5.3 pairing.',
    price: 149.99,
    originalPrice: 199.99,
    category: 'Electronics',
    brand: 'AeroPulse',
    image: '/images/products/headphones.jpg',
    stock: 34,
    rating: 4.8,
    numReviews: 312,
    featured: true,
    isOffer: true,
    badge: 'Best Seller',
    specs: [
      { label: 'Connectivity', value: 'Bluetooth 5.3 & 3.5mm Aux' },
      { label: 'Battery Life', value: '40 Hours (ANC On)' },
      { label: 'Driver Size', value: '40mm Neodymium' },
      { label: 'Weight', value: '248 g' },
    ],
  },
  {
    name: 'NovaBook Pro 14 Laptop',
    description:
      'Ultralight aluminum ultrabook powered by a 12-core processor, 16GB unified memory, 512GB NVMe SSD, and a vivid 14-inch 2.8K anti-glare display tailored for creators and developers.',
    price: 949.0,
    originalPrice: 1099.0,
    category: 'Electronics',
    brand: 'NovaTech',
    image: '/images/products/laptop.jpg',
    stock: 12,
    rating: 4.9,
    numReviews: 184,
    featured: true,
    isOffer: true,
    badge: 'Top Rated',
    specs: [
      { label: 'Display', value: '14" 2.8K IPS 120Hz' },
      { label: 'Memory / Storage', value: '16GB RAM / 512GB SSD' },
      { label: 'Battery', value: 'Up to 15 Hours' },
      { label: 'Ports', value: '2x USB-C, HDMI, Audio Jack' },
    ],
  },
  {
    name: 'ChronoFit X Smart Watch',
    description:
      'Track heart rate, blood oxygen, sleep cycles, and 100+ workouts on a crisp always-on AMOLED screen. Water resistant up to 50m with built-in GPS and 10-day battery endurance.',
    price: 199.0,
    originalPrice: 249.0,
    category: 'Electronics',
    brand: 'ChronoFit',
    image: '/images/products/smartwatch.jpg',
    stock: 28,
    rating: 4.7,
    numReviews: 267,
    featured: true,
    isOffer: false,
    badge: 'Featured',
    specs: [
      { label: 'Display', value: '1.43" AMOLED Always-On' },
      { label: 'Water Resistance', value: '5 ATM (50m)' },
      { label: 'Battery Life', value: '10 Days Typical Use' },
      { label: 'Sensors', value: 'GPS, SpO2, HR, Compass' },
    ],
  },
  {
    name: 'SoundWave Mini Bluetooth Speaker',
    description:
      'Compact 360-degree portable speaker delivering punchy bass and crisp vocals. IPX7 waterproof shell makes it ideal for desks, patios, and weekend travel.',
    price: 59.99,
    originalPrice: 79.99,
    category: 'Electronics',
    brand: 'SoundWave',
    image: '/images/products/speaker.jpg',
    stock: 46,
    rating: 4.6,
    numReviews: 149,
    featured: false,
    isOffer: true,
    badge: 'Flash Deal',
    specs: [
      { label: 'Output Power', value: '20W Stereo' },
      { label: 'Waterproof Rating', value: 'IPX7' },
      { label: 'Playtime', value: '16 Hours' },
      { label: 'Charging', value: 'USB-C Fast Charge' },
    ],
  },

  // Fashion (4)
  {
    name: 'UrbanStride Running Sneakers',
    description:
      'Breathable engineered mesh sneakers with responsive dual-density foam midsoles and high-traction rubber outsoles for effortless daily runs and city commutes.',
    price: 89.99,
    originalPrice: 119.99,
    category: 'Fashion',
    brand: 'UrbanStride',
    image: '/images/products/sneakers.jpg',
    stock: 42,
    rating: 4.7,
    numReviews: 221,
    featured: true,
    isOffer: true,
    badge: 'Hot Deal',
    specs: [
      { label: 'Upper Material', value: 'Breathable Fly-Mesh' },
      { label: 'Midsole', value: 'CloudBounce EVA Foam' },
      { label: 'Fit', value: 'True to Size' },
      { label: 'Weight', value: '260 g (per shoe)' },
    ],
  },
  {
    name: 'Classic Indigo Denim Jacket',
    description:
      'Timeless trucker silhouette tailored from heavyweight washed cotton denim with matte gunmetal buttons, twin chest pockets, and reinforced contrast stitching.',
    price: 74.5,
    originalPrice: null,
    category: 'Fashion',
    brand: 'NorthLoft',
    image: '/images/products/denim-jacket.jpg',
    stock: 25,
    rating: 4.6,
    numReviews: 118,
    featured: true,
    isOffer: false,
    badge: 'New Arrival',
    specs: [
      { label: 'Fabric', value: '100% Organic Cotton Denim' },
      { label: 'Fit', value: 'Relaxed Regular Fit' },
      { label: 'Care', value: 'Machine Wash Cold' },
      { label: 'Pockets', value: '4 Exterior, 2 Interior' },
    ],
  },
  {
    name: 'Merino Knit Crewneck Sweater',
    description:
      'Refined everyday crewneck woven from ultra-soft temperature-regulating merino wool blend. Ribbed cuffs and collar maintain shape season after season.',
    price: 64.0,
    originalPrice: 84.0,
    category: 'Fashion',
    brand: 'NorthLoft',
    image: '/images/products/sweater.jpg',
    stock: 19,
    rating: 4.5,
    numReviews: 94,
    featured: false,
    isOffer: true,
    badge: 'Save 24%',
    specs: [
      { label: 'Material', value: '70% Merino Wool, 30% Cotton' },
      { label: 'Neckline', value: 'Classic Crewneck' },
      { label: 'Season', value: 'All-Season Layering' },
      { label: 'Fit', value: 'Tailored' },
    ],
  },
  {
    name: 'Essential Everyday Cotton Hoodie',
    description:
      'Cozy brushed-fleece pullover hoodie crafted for effortless layering. Features a double-lined drawstring hood, kangaroo pocket, and pre-shrunk durability.',
    price: 49.99,
    originalPrice: null,
    category: 'Fashion',
    brand: 'UrbanStride',
    image: '/images/products/hoodie.jpg',
    stock: 52,
    rating: 4.6,
    numReviews: 176,
    featured: false,
    isOffer: false,
    badge: '',
    specs: [
      { label: 'Fabric Weight', value: '340 GSM Fleece' },
      { label: 'Composition', value: '85% Cotton, 15% Polyester' },
      { label: 'Fit', value: 'Unisex Relaxed' },
      { label: 'Care', value: 'Tumble Dry Low' },
    ],
  },

  // Home & Kitchen (4)
  {
    name: 'BaristaBrew Espresso Maker',
    description:
      'Craft café-quality lattes and cappuccinos at home with a 15-bar Italian pressure pump, precision PID temperature control, stainless steel steam wand, and removable water tank.',
    price: 279.0,
    originalPrice: 349.0,
    category: 'Home & Kitchen',
    brand: 'BaristaBrew',
    image: '/images/products/espresso.jpg',
    stock: 9,
    rating: 4.8,
    numReviews: 204,
    featured: true,
    isOffer: true,
    badge: 'Limited Offer',
    specs: [
      { label: 'Pressure', value: '15-Bar Pump' },
      { label: 'Water Tank', value: '1.8 L Removable' },
      { label: 'Body', value: 'Brushed Stainless Steel' },
      { label: 'Power', value: '1450 W' },
    ],
  },
  {
    name: 'AeroCrisp Digital Air Fryer 5.5L',
    description:
      'Enjoy golden, crispy favorites using up to 85% less oil. Eight one-touch cooking presets, rapid 360-degree air circulation, and dishwasher-safe non-stick basket.',
    price: 99.99,
    originalPrice: 129.99,
    category: 'Home & Kitchen',
    brand: 'AeroCrisp',
    image: '/images/products/air-fryer.jpg',
    stock: 22,
    rating: 4.7,
    numReviews: 298,
    featured: false,
    isOffer: true,
    badge: 'Best Value',
    specs: [
      { label: 'Capacity', value: '5.5 Liters' },
      { label: 'Temperature Range', value: '80°C – 200°C' },
      { label: 'Presets', value: '8 Smart Programs' },
      { label: 'Power', value: '1700 W' },
    ],
  },
  {
    name: 'Nordic Ceramic Table Lamp',
    description:
      'Sculptural matte-ceramic base paired with a warm linen drum shade casts soft ambient light ideal for bedrooms, reading nooks, and modern workspaces.',
    price: 54.0,
    originalPrice: null,
    category: 'Home & Kitchen',
    brand: 'CasaLume',
    image: '/images/products/table-lamp.svg',
    stock: 18,
    rating: 4.6,
    numReviews: 73,
    featured: false,
    isOffer: false,
    badge: '',
    specs: [
      { label: 'Height', value: '42 cm' },
      { label: 'Bulb Included', value: 'LED Warm White (E27)' },
      { label: 'Shade', value: 'Woven Natural Linen' },
      { label: 'Cord Length', value: '1.8 m Braided' },
    ],
  },
  {
    name: 'PureAir HEPA Smart Purifier',
    description:
      'Capture 99.97% of dust, pollen, pet dander, and odors with true H13 HEPA filtration and activated carbon layers. Whisper-quiet sleep mode rated at just 24 dB.',
    price: 139.0,
    originalPrice: null,
    category: 'Home & Kitchen',
    brand: 'PureAir',
    image: '/images/products/air-purifier.svg',
    stock: 14,
    rating: 4.7,
    numReviews: 129,
    featured: false,
    isOffer: false,
    badge: 'Eco Choice',
    specs: [
      { label: 'Coverage Area', value: 'Up to 450 sq ft' },
      { label: 'Filter Type', value: 'H13 True HEPA + Carbon' },
      { label: 'Noise Level', value: '24 dB (Sleep Mode)' },
      { label: 'Timer', value: '2 / 4 / 8 Hours' },
    ],
  },

  // Beauty & Care (4)
  {
    name: 'GlowLift Vitamin C Serum',
    description:
      'Brightening daily serum formulated with 15% stabilized Vitamin C, hyaluronic acid, and botanical ferulic extract to visibly boost radiance and even skin tone.',
    price: 32.0,
    originalPrice: 42.0,
    category: 'Beauty & Care',
    brand: 'LumaSkin',
    image: '/images/products/vitamin-c-serum.svg',
    stock: 60,
    rating: 4.8,
    numReviews: 342,
    featured: false,
    isOffer: true,
    badge: 'Top Pick',
    specs: [
      { label: 'Volume', value: '30 ml Dropper Bottle' },
      { label: 'Key Actives', value: '15% Vit C + Hyaluronic' },
      { label: 'Skin Type', value: 'All Skin Types' },
      { label: 'Formula', value: 'Vegan & Cruelty-Free' },
    ],
  },
  {
    name: 'VelvetMist Botanical Perfume',
    description:
      'Modern unisex eau de parfum blending crisp bergamot, white iris, cedarwood, and warm amber for a balanced signature scent that lasts up to 10 hours.',
    price: 68.0,
    originalPrice: null,
    category: 'Beauty & Care',
    brand: 'VelvetMist',
    image: '/images/products/perfume.jpg',
    stock: 27,
    rating: 4.9,
    numReviews: 112,
    featured: true,
    isOffer: false,
    badge: 'Luxury',
    specs: [
      { label: 'Concentration', value: 'Eau de Parfum' },
      { label: 'Volume', value: '50 ml' },
      { label: 'Top Notes', value: 'Bergamot, Pear Blossom' },
      { label: 'Base Notes', value: 'Cedarwood, Amber Musk' },
    ],
  },
  {
    name: 'IonicPro Hair Dryer',
    description:
      'Fast-drying brushless motor dryer with intelligent heat control and negative-ion conditioning to minimize frizz and protect natural shine.',
    price: 89.0,
    originalPrice: 115.0,
    category: 'Beauty & Care',
    brand: 'IonicPro',
    image: '/images/products/hair-dryer.jpg',
    stock: 16,
    rating: 4.6,
    numReviews: 88,
    featured: false,
    isOffer: false,
    badge: '',
    specs: [
      { label: 'Motor Speed', value: '110,000 RPM Brushless' },
      { label: 'Heat Settings', value: '3 Temp + Cool Shot' },
      { label: 'Attachments', value: 'Concentrator & Diffuser' },
      { label: 'Weight', value: '380 g' },
    ],
  },
  {
    name: 'HydraCalm Daily Skincare Set',
    description:
      'Complete three-step minimalist routine featuring a gentle foaming cleanser, niacinamide balancing toner, and ceramide barrier moisturizer in travel-ready sizes.',
    price: 58.0,
    originalPrice: null,
    category: 'Beauty & Care',
    brand: 'LumaSkin',
    image: '/images/products/skincare-set.svg',
    stock: 31,
    rating: 4.7,
    numReviews: 145,
    featured: false,
    isOffer: false,
    badge: 'Gift Set',
    specs: [
      { label: 'Includes', value: 'Cleanser, Toner, Cream' },
      { label: 'Fragrance', value: 'Fragrance-Free' },
      { label: 'Tested', value: 'Dermatologist Tested' },
      { label: 'Supply', value: '60 Days' },
    ],
  },

  // Sports & Fitness (4)
  {
    name: 'FlexGrip Non-Slip Yoga Mat',
    description:
      'Extra-cushioned 6mm eco-friendly TPE exercise mat with laser-etched alignment lines and textured dual-sided grip for yoga, Pilates, and home workouts.',
    price: 38.0,
    originalPrice: null,
    category: 'Sports & Fitness',
    brand: 'FlexGrip',
    image: '/images/products/yoga-mat.svg',
    stock: 44,
    rating: 4.7,
    numReviews: 163,
    featured: false,
    isOffer: false,
    badge: '',
    specs: [
      { label: 'Dimensions', value: '183 x 61 cm' },
      { label: 'Thickness', value: '6 mm High-Density TPE' },
      { label: 'Accessory', value: 'Carrying Strap Included' },
      { label: 'Surface', value: 'Sweat-Resistant Non-Slip' },
    ],
  },
  {
    name: 'PowerBlock Adjustable Dumbbells',
    description:
      'Replace an entire dumbbell rack with one compact quick-dial pair. Smoothly adjust weight from 5 lb to 40 lb per hand in seconds with knurled anti-slip steel handles.',
    price: 189.0,
    originalPrice: 229.0,
    category: 'Sports & Fitness',
    brand: 'PowerBlock',
    image: '/images/products/dumbbells.svg',
    stock: 8,
    rating: 4.8,
    numReviews: 192,
    featured: true,
    isOffer: true,
    badge: 'Power Deal',
    specs: [
      { label: 'Weight Range', value: '5 – 40 lb Each' },
      { label: 'Mechanism', value: 'Quick-Lock Dial System' },
      { label: 'Grip', value: 'Knurled Chrome Steel' },
      { label: 'Includes', value: 'Pair + Storage Trays' },
    ],
  },
  {
    name: 'ThermoFlow Insulated Steel Bottle',
    description:
      'Triple-wall vacuum-insulated 750ml stainless steel bottle keeps drinks icy cold for 24 hours or piping hot for 12 hours with a leakproof flip-straw lid.',
    price: 28.0,
    originalPrice: null,
    category: 'Sports & Fitness',
    brand: 'ThermoFlow',
    image: '/images/products/water-bottle.svg',
    stock: 72,
    rating: 4.8,
    numReviews: 256,
    featured: false,
    isOffer: false,
    badge: 'BPA Free',
    specs: [
      { label: 'Capacity', value: '750 ml (25 oz)' },
      { label: 'Material', value: '18/8 Food-Grade Steel' },
      { label: 'Cold Retention', value: 'Up to 24 Hours' },
      { label: 'Finish', value: 'Powder-Coated Matte' },
    ],
  },
  {
    name: 'TrailBlazer 28L Daypack',
    description:
      'Weather-resistant hiking and gym daypack equipped with ventilated back panel, dual bottle sleeves, trekking pole loops, and hidden anti-theft zip pocket.',
    price: 69.99,
    originalPrice: null,
    category: 'Sports & Fitness',
    brand: 'TrailBlazer',
    image: '/images/products/daypack.svg',
    stock: 21,
    rating: 4.6,
    numReviews: 87,
    featured: false,
    isOffer: false,
    badge: '',
    specs: [
      { label: 'Capacity', value: '28 Liters' },
      { label: 'Fabric', value: 'Ripstop Water-Repellent Nylon' },
      { label: 'Weight', value: '680 g' },
      { label: 'Compartments', value: '5 Organized Zones' },
    ],
  },

  // Accessories (4)
  {
    name: 'PolarVue Aviator Sunglasses',
    description:
      'Lightweight titanium-frame aviators featuring UV400 polarized lenses that eliminate glare while preserving vivid natural contrast on bright drives and sunny days.',
    price: 45.0,
    originalPrice: 65.0,
    category: 'Accessories',
    brand: 'PolarVue',
    image: '/images/products/sunglasses.svg',
    stock: 38,
    rating: 4.6,
    numReviews: 134,
    featured: false,
    isOffer: true,
    badge: 'Save 31%',
    specs: [
      { label: 'Protection', value: '100% UV400 Polarized' },
      { label: 'Frame', value: 'Lightweight Alloy' },
      { label: 'Lens Width', value: '58 mm' },
      { label: 'Case', value: 'Hard Case & Cloth Included' },
    ],
  },
  {
    name: 'Nomad Minimalist Leather Wallet',
    description:
      'Slim RFID-blocking bifold handcrafted from full-grain vegetable-tanned leather. Comfortably holds up to 8 cards plus folded bills without pocket bulk.',
    price: 39.99,
    originalPrice: null,
    category: 'Accessories',
    brand: 'NomadGoods',
    image: '/images/products/wallet.svg',
    stock: 49,
    rating: 4.7,
    numReviews: 215,
    featured: false,
    isOffer: false,
    badge: 'RFID Safe',
    specs: [
      { label: 'Material', value: 'Full-Grain Leather' },
      { label: 'Capacity', value: '6–8 Cards + Cash Slot' },
      { label: 'Security', value: 'RFID Blocking Liner' },
      { label: 'Thickness', value: '0.9 cm Slim Profile' },
    ],
  },
  {
    name: 'VeloTech Commuter Backpack',
    description:
      'Sleek urban tech backpack engineered with a padded 16-inch laptop sleeve, magnetic quick-access pocket, luggage pass-through strap, and waterproof coated zippers.',
    price: 84.0,
    originalPrice: null,
    category: 'Accessories',
    brand: 'VeloTech',
    image: '/images/products/backpack.svg',
    stock: 23,
    rating: 4.8,
    numReviews: 178,
    featured: true,
    isOffer: false,
    badge: 'Editor Pick',
    specs: [
      { label: 'Laptop Sleeve', value: 'Fits up to 16"' },
      { label: 'Capacity', value: '22 Liters' },
      { label: 'Material', value: 'Recycled Waterproof Canvas' },
      { label: 'Features', value: 'Trolley Strap & USB Port' },
    ],
  },
  {
    name: 'Heritage Chronograph Wrist Watch',
    description:
      'Refined minimalist analog chronograph featuring sapphire-coated mineral glass, Japanese quartz movement, brushed steel bezel, and supple quick-release leather strap.',
    price: 129.0,
    originalPrice: 169.0,
    category: 'Accessories',
    brand: 'Heritage',
    image: '/images/products/wristwatch.svg',
    stock: 15,
    rating: 4.8,
    numReviews: 109,
    featured: false,
    isOffer: false,
    badge: 'Classic',
    specs: [
      { label: 'Case Diameter', value: '41 mm Stainless Steel' },
      { label: 'Movement', value: 'Japanese Quartz Chronograph' },
      { label: 'Water Resistance', value: '5 ATM (50m)' },
      { label: 'Strap', value: '20 mm Genuine Leather' },
    ],
  },
];

async function seedDatabase({ reset = false, closeConnection = false } = {}) {
  try {
    if (reset) {
      await Promise.all([Order.deleteMany({}), Product.deleteMany({}), User.deleteMany({})]);
      console.log('[Seed] Cleared existing orders, products, and users.');
    }

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@novamart.com').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!';
    const adminName = process.env.ADMIN_NAME || 'Store Admin';

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        phone: '+1 (555) 201-8899',
        address: {
          street: '450 Market Street, Suite 1200',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'United States',
        },
      });
      console.log(`[Seed] Created admin user: ${adminEmail}`);
    }

    const demoEmail = (process.env.DEMO_USER_EMAIL || 'alex@example.com').toLowerCase();
    const demoPassword = process.env.DEMO_USER_PASSWORD || 'Customer123!';
    const demoName = process.env.DEMO_USER_NAME || 'Alex Morgan';

    let customer = await User.findOne({ email: demoEmail });
    if (!customer) {
      customer = await User.create({
        name: demoName,
        email: demoEmail,
        password: demoPassword,
        role: 'user',
        phone: '+1 (555) 482-9910',
        address: {
          street: '742 Evergreen Terrace',
          city: 'Austin',
          state: 'TX',
          postalCode: '78701',
          country: 'United States',
        },
      });
      console.log(`[Seed] Created demo customer: ${demoEmail}`);
    }

    const existingProductCount = await Product.countDocuments();
    let products;
    if (existingProductCount === 0) {
      products = await Product.insertMany(sampleProducts);
      console.log(`[Seed] Inserted ${products.length} sample products.`);
    } else {
      products = await Product.find();
      console.log(`[Seed] Products already exist (${existingProductCount}). Skipping product seed.`);
    }

    const existingOrders = await Order.countDocuments();
    if (existingOrders === 0 && products.length >= 6 && customer) {
      const p = (idx) => products[idx % products.length];

      const orderDefs = [
        {
          orderNumber: 'NM-261210-A4F91B',
          status: 'Delivered',
          paymentMethod: 'Card',
          paymentStatus: 'Paid',
          daysAgo: 9,
          items: [
            { product: p(0), quantity: 1 },
            { product: p(18), quantity: 2 },
          ],
          couponCode: 'NOVA10',
        },
        {
          orderNumber: 'NM-261215-C8E20D',
          status: 'Shipped',
          paymentMethod: 'UPI',
          paymentStatus: 'Paid',
          daysAgo: 4,
          items: [{ product: p(4), quantity: 1 }, { product: p(22), quantity: 1 }],
          couponCode: '',
        },
        {
          orderNumber: 'NM-261218-F1B73E',
          status: 'Processing',
          paymentMethod: 'Card',
          paymentStatus: 'Paid',
          daysAgo: 1,
          items: [{ product: p(8), quantity: 1 }],
          couponCode: 'SAVE20',
        },
      ];

      for (const def of orderDefs) {
        const orderItems = def.items.map(({ product, quantity }) => ({
          product: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity,
        }));
        const subtotal = orderItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
        const totals = calculateTotals(subtotal, def.couponCode);
        const createdAt = new Date(Date.now() - def.daysAgo * 24 * 60 * 60 * 1000);

        await Order.create({
          orderNumber: def.orderNumber,
          user: customer._id,
          items: orderItems,
          customerInfo: {
            fullName: customer.name,
            email: customer.email,
            phone: customer.phone,
          },
          shippingAddress: customer.address,
          paymentMethod: def.paymentMethod,
          paymentStatus: def.paymentStatus,
          couponCode: totals.couponCode,
          discountAmount: totals.discountAmount,
          subtotal: totals.subtotal,
          shippingFee: totals.shippingFee,
          tax: totals.tax,
          totalAmount: totals.totalAmount,
          status: def.status,
          createdAt,
          updatedAt: createdAt,
        });
      }
      console.log(`[Seed] Created ${orderDefs.length} sample customer orders.`);
    }

    return {
      productsCount: await Product.countDocuments(),
      usersCount: await User.countDocuments(),
      ordersCount: await Order.countDocuments(),
    };
  } finally {
    if (closeConnection) {
      await disconnectDB();
    }
  }
}

if (require.main === module) {
  const shouldReset = process.argv.includes('--reset');
  connectDB()
    .then(() => seedDatabase({ reset: shouldReset, closeConnection: true }))
    .then((summary) => {
      console.log('[Seed] Complete:', summary);
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, sampleProducts };
