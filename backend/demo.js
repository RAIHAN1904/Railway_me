const express = require('express');
const app = express();
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();
const { randomUUID } = require('crypto');

const SSLCommerzPayment = require('sslcommerz-lts');
const store_id = process.env.STORE_ID;
const store_passwd = process.env.STORE_PASSWORD;
const is_live = false;

const PORT = 5050;

// Middlewares
app.use(cors({
  origin: '*',
  exposedHeaders: ['Location'],
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.json());

function generateRandId() {
  return randomUUID().slice(0, 8).toUpperCase();
}

// UPDATED: Payment Initialization
app.post("/ssl", async (req, res) => {
  const { description } = req.body; // You were sending only description
  console.log(req.body);

  const data = {
    total_amount: 10,
    currency: 'BDT',
    tran_id: generateRandId(),
    success_url: 'http://localhost:5050/success',
    fail_url: 'http://localhost:5050/fail',
    cancel_url: 'http://localhost:5050/cancel',
    ipn_url: 'http://localhost:5050/ipn',
    shipping_method: 'Courier',
    product_name: description || 'Computer.', // UPDATED: put description into product_name
    product_category: 'Electronic',
    product_profile: 'general',
    cus_name: 'Customer Name',
    cus_email: 'customer@example.com',
    cus_add1: 'Dhaka',
    cus_add2: 'Dhaka',
    cus_city: 'Dhaka',
    cus_state: 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: '01711111111',
    cus_fax: '01711111111',
    ship_name: 'Ship Name',
    ship_add1: 'Dhaka',
    ship_add2: 'Dhaka',
    ship_city: 'Dhaka',
    ship_state: 'Dhaka',
    ship_postcode: 1000,
    ship_country: 'Bangladesh',
  };

  try {
    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    const apiResponse = await sslcz.init(data);

    let GatewayPageURL = apiResponse.GatewayPageURL;
    console.log('Redirecting to:', GatewayPageURL);

    // UPDATED: Instead of 302 redirect, send JSON containing the URL
    return res.status(200).json({ url: GatewayPageURL }); // ADDED
  } catch (err) {
    console.error('SSL Init Error:', err);
    return res.status(500).json({
      error: 'Payment initiation failed',
    });
  }
});

// Success, fail, cancel, ipn routes (same as before)

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
