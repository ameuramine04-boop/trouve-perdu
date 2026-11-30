require('dotenv').config();
const express = require('express');
const cors = require('cors');
const prisma = require('./prisma');
const itemsRoutes = require('./routes/itemsRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ message: 'API opérationnelle' });
  } catch (err) {
    next(err);
  }
});

app.use('/api/items', itemsRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route introuvable' });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'JSON mal formé' });
  }
  console.error(err);
  res.status(500).json({ message: 'Erreur interne du serveur' });
});

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await prisma.$connect();
    console.log('Connexion MySQL établie');
    app.listen(PORT, () => {
      console.log(`Serveur démarré sur le port ${PORT}`);
    });
  } catch (err) {
    console.error('Erreur de connexion à la base de données :', err);
    process.exit(1);
  }
}

start();