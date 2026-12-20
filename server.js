require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./seed/seed');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 5000;

// Security headers (configured so inline SVG / local assets / Lucide work smoothly)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim())
  : [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve Lucide icons locally from node_modules for guaranteed offline reliability
app.use('/vendor/lucide', express.static(path.join(__dirname, 'node_modules', 'lucide', 'dist', 'umd')));

// Serve static frontend assets
app.use(express.static(path.join(__dirname, 'public')));

// API health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'NovaMart E-commerce API',
    timestamp: new Date().toISOString(),
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// 404 for unmatched API paths
app.use(notFound);

// Friendly HTML fallback for unknown page routes
app.get('*', (req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Centralized error handler
app.use(errorHandler);

async function startServer() {
  try {
    const dbInfo = await connectDB();

    const shouldAutoSeed = process.env.AUTO_SEED !== 'false';
    if (shouldAutoSeed || dbInfo.mode === 'memory') {
      await seedDatabase({ reset: false, closeConnection: false });
    }

    const server = app.listen(PORT, () => {
      console.log(`\n================================================`);
      console.log(`  NovaMart E-commerce Store is running!`);
      console.log(`  Storefront : http://localhost:${PORT}`);
      console.log(`  Products   : http://localhost:${PORT}/products.html`);
      console.log(`  Admin Panel: http://localhost:${PORT}/admin.html`);
      console.log(`  API Health : http://localhost:${PORT}/api/health`);
      console.log(`  Database   : ${dbInfo.mode === 'memory' ? 'In-Memory MongoDB (Dev Fallback)' : 'MongoDB'}`);
      console.log(`================================================\n`);
    });

    const shutdown = async () => {
      console.log('\n[Server] Gracefully shutting down...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[Server] Fatal startup error:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
