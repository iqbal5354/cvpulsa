const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const ORDERS_FILE = path.join(__dirname, 'orders.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

function loadOrders() {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return [];
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
}
function saveOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

const RATES = {
  "Telkomsel": 0.78,
  "XL/Axis": 0.80,
  "Indosat": 0.79,
  "Three": 0.76,
  "Smartfren": 0.75
};

app.get('/api/rates', (req, res) => res.json(RATES));

app.post('/api/convert', (req, res) => {
  const { provider, nominal, senderNumber, payoutMethod, payoutAccountName, payoutAccount } = req.body;
  if (!provider || !nominal || !senderNumber || !payoutMethod || !payoutAccount) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (!RATES[provider]) return res.status(400).json({ error: 'Unsupported provider' });

  const numericNominal = Number(nominal);
  if (isNaN(numericNominal) || numericNominal <= 0) return res.status(400).json({ error: 'Invalid nominal' });

  const rate = RATES[provider];
  const payout = Math.floor(numericNominal * rate);

  const order = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    provider,
    nominal: numericNominal,
    rate,
    payout,
    senderNumber,
    payoutMethod,
    payoutAccountName,
    payoutAccount,
    status: 'pending'
  };

  const orders = loadOrders();
  orders.push(order);
  saveOrders(orders);

  res.json({ order });
});

app.get('/api/orders', (req, res) => {
  res.json(loadOrders());
});

app.listen(PORT, () => console.log(`Running at http://localhost:${PORT}`));