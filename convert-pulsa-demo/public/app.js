const ADMIN_WA = "6281234567890"; // ganti dengan nomor admin tujuan

const providerEl = document.getElementById('provider');
const nominalEl = document.getElementById('nominal');
const senderEl = document.getElementById('senderNumber');
const payoutMethodEl = document.getElementById('payoutMethod');
const payoutNameEl = document.getElementById('payoutName');
const payoutAccountEl = document.getElementById('payoutAccount');
const calcBox = document.getElementById('calcBox');
const form = document.getElementById('convertForm');
const resultBox = document.getElementById('result');
const ordersList = document.getElementById('ordersList');
const refreshBtn = document.getElementById('refreshOrders');

let rates = {};

async function loadRates() {
  const resp = await fetch('/api/rates');
  rates = await resp.json();
  providerEl.innerHTML = '';
  Object.keys(rates).forEach(p => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    providerEl.appendChild(opt);
  });
  updateCalc();
}

function updateCalc() {
  const provider = providerEl.value;
  const nom = Number(nominalEl.value || 0);
  if (!provider || !rates[provider] || nom <= 0) {
    calcBox.textContent = 'Payout estimasi: -';
    return;
  }
  const payout = Math.floor(nom * rates[provider]);
  calcBox.textContent = `Payout estimasi: Rp ${payout.toLocaleString()} (rate ${rates[provider]})`;
}

nominalEl.addEventListener('input', updateCalc);
providerEl.addEventListener('change', updateCalc);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  resultBox.textContent = 'Memproses...';

  const payload = {
    provider: providerEl.value,
    nominal: Number(nominalEl.value),
    senderNumber: senderEl.value,
    payoutMethod: payoutMethodEl.value,
    payoutAccountName: payoutNameEl.value,
    payoutAccount: payoutAccountEl.value
  };

  try {
    const resp = await fetch('/api/convert', {
      method: 'POST',
      headers: {'content-type':'application/json'},
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!resp.ok) throw data;

    const waText = `
*ORDER CONVERT PULSA*
Provider: ${data.order.provider}
Nominal: Rp ${data.order.nominal}
No. Pengirim: ${data.order.senderNumber}
Metode Payout: ${data.order.payoutMethod}
Atas Nama: ${data.order.payoutAccountName}
No Rek/Akun: ${data.order.payoutAccount}
Payout Estimasi: Rp ${data.order.payout}
Order ID: ${data.order.id}
`.trim();

    const waUrl = `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(waText)}`;

    resultBox.innerHTML = `
      <strong>✅ Order Dibuat (ID: ${data.order.id})</strong><br>
      Est. Payout: Rp ${data.order.payout.toLocaleString()}<br>
      Status: ${data.order.status}<br><br>
      <button id="sendWaBtn" class="btn-whatsapp">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="20" height="20" fill="white">
          <path d="M16 0C7.164 0 0 6.99 0 15.615c0 2.754.77 5.35 2.105 7.605L0 32l9.023-2.957c2.512 1.377 5.388 2.17 8.477 2.17 8.836 0 16-6.99 16-15.615S24.836 0 16 0zm0 29.09c-2.756 0-5.326-.768-7.477-2.094l-.537-.324-5.367 1.762 1.758-5.137-.352-.547c-1.207-1.91-1.84-4.117-1.84-6.635C2.186 8.58 8.35 2.91 16 2.91s13.813 5.67 13.813 12.615S23.65 29.09 16 29.09zM23.633 19.41c-.402-.2-2.375-1.168-2.742-1.3-.367-.136-.637-.2-.91.2s-1.043 1.3-1.278 1.57c-.236.268-.471.3-.873.1-.402-.2-1.699-.61-3.234-1.94-1.195-1.062-2.004-2.37-2.238-2.77-.234-.4-.025-.615.176-.815.182-.18.402-.47.604-.7.201-.234.268-.4.402-.668.134-.268.067-.5-.033-.7-.1-.2-.91-2.193-1.246-3.01-.328-.787-.662-.68-.91-.69-.236-.01-.51-.012-.781-.012-.268 0-.702.1-1.07.5-.367.4-1.402 1.37-1.402 3.34s1.434 3.875 1.633 4.145c.201.268 2.82 4.48 6.84 6.285.957.414 1.703.662 2.285.85.959.305 1.832.262 2.523.158.771-.115 2.375-.969 2.707-1.91.334-.936.334-1.736.232-1.91-.1-.176-.367-.268-.77-.467z"/>
        </svg>
        Kirim ke WhatsApp
      </button>
      <br><br>
      <small>Catatan: ini hanya demo. Di sistem nyata, order akan diproses otomatis/CS.</small>
    `;

    document.getElementById('sendWaBtn').addEventListener('click', () => {
      window.open(waUrl, "_blank");
    });

    loadOrders();
  } catch (err) {
    resultBox.textContent = '❌ Gagal membuat order: ' + (err.error || JSON.stringify(err));
  }
});

async function loadOrders() {
  const resp = await fetch('/api/orders');
  const list = await resp.json();
  ordersList.textContent = JSON.stringify(list.slice().reverse(), null, 2);
}

refreshBtn.addEventListener('click', loadOrders);

loadRates();
loadOrders();