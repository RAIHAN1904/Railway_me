
// service/**
const express = require('express');
const router = express.Router();
const pool = require("./db").default;
const { randomUUID } = require('crypto');
const axios = require('axios');

// Import your auth middleware
const authentication = require('../middleware/authentication');

const SSLCommerzPayment = require('sslcommerz-lts');
const store_id = process.env.STORE_ID;
const store_passwd = process.env.STORE_PASSWORD;
const is_live = false;

const gemini_api_url = process.env.GEMINI_API_URL;
const gemini_api_key = process.env.GEMINI_API_KEY;
const frontend_url = process.env.FRONTEND_URL;
const backend_url = process.env.BACKEND_URL;

const jwt_secret_key = process.env.JWT_SECRET_KEY;


function generateRandId() {
  return randomUUID().slice(0, 8).toUpperCase();
}

async function translateWords(words) {
  if (!Array.isArray(words) || words.length === 0) {
    throw new Error('Input must be a non-empty array of words');
  }
  // Filter out invalid or empty words and join valid ones into a comma-separated string
  const validWords = words.filter(word => typeof word === 'string' && word.trim() !== '');
  if (validWords.length === 0) {
    throw new Error('No valid words provided');
  }
  const wordsString = validWords.join(',');

  try {
    const response = await axios.post(
      `${gemini_api_url}?key=${gemini_api_key}`,
      {
        contents: [
          {
            role: 'user',
            parts: [{
              text: `Translate the following words into Bangla and return only the translated words as a comma-separated string, 
                without any explanations or additional text: ${wordsString}`
            }]
          }
        ]
      }
    );

    const translatedString = response.data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    // Split the response back into an array, preserving order
    const translatedWords = translatedString.split(',').map(word => word.trim());

    // Create result array, filling in 'Invalid or empty word' for any invalid inputs
    const result = [];
    let translatedIndex = 0;
    for (const word of words) {
      if (typeof word !== 'string' || word.trim() === '') {
        result.push('Invalid or empty word');
      } else {
        result.push(translatedWords[translatedIndex] || 'Translation not available');
        translatedIndex++;
      }
    }

    return result;
  } catch (error) {
    console.error('Error translating words:', error.response?.data || error.message);
    return words.map(() => 'Translation error');
  }
}


router.post('/ask-gemini', async (req, res) => {
  const words = req.body.words;

  // Validate input
  if (!Array.isArray(words) || words.length === 0) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'The "words" field must be a non-empty array'
    });
  }

  try {
    const translatedWords = await translateWords(words);
    res.json(translatedWords); // Return raw array of translated words
  } catch (error) {
    console.error('Translation error:', error.message);
    res.status(500).json({ error: 'Error processing translations' });
  }
});

const CalculateVat = (amount, seatClass) => {
    if (seatClass.includes('AC')) return amount * 0.15; // 15% VAT for AC classes
    return 0; // No VAT for others
};
// Function to format date and time
const formatDateTime = (date) => {
    const pad = (n) => n.toString().padStart(2, '0');
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const year = date.getFullYear();
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    return `${day}-${month}-${year} ${hours}:${minutes}`;
};

router.post('/buy/confirmed-redirect', async (req, res) => {
  const { val_id, amount, value_a, value_b, value_c, value_d, tran_id } = req.body;

  const passenger_id = value_a, route_id = value_b, seat_string = value_d;
  const [journey_date, seat_class, train_id, departure_time, arrival_time] = value_c.split(',');

  console.log('confirmed-redirect hit');

  if (!val_id) {
    return res.status(400).send('val_id missing');
  }

  // verify payment from sslcommerz:
  const response = await axios.get(
    `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`,
    {
      params: { val_id, store_id: store_id, store_passwd: store_passwd, v: 1, format: 'json' }
    }
  );

  const paymentData = response.data;
  console.log(paymentData);
  if (paymentData.status !== 'VALID') {
    return res.status(400).json({ message: 'payment not verified' });
  }

  const seat_ids = seat_string.split(' ').map(Number);

  const booking_data = await pool.query(
    `select * from book_multiple_seats_for_passenger($1::int[], $2::int, $3::date, $4::int, $5::text)`,
    [seat_ids, parseInt(route_id), journey_date, parseInt(passenger_id), tran_id]
  );

  console.log(booking_data);

  const train_data = await pool.query(
    `select * from trains where train_id = $1`,
    [train_id]
  );

  const route_data = await pool.query(
    `SELECT src.name AS source_station, dest.name AS destination_station
    FROM routes r JOIN stations src ON r.source_id = src.station_id JOIN stations dest ON r.destination_id = dest.station_id
    WHERE r.route_id = $1`,
    [route_id]
  );

  const passenger_data = await pool.query(
    `select * from get_passenger_details($1)`,
    [passenger_id]
  )

  // these data will be printed on the ticket. so include as much as possible,
  // use gemini api to translate:
  const date = new Date(`${journey_date.split("-").reverse().join("-")}T${departure_time}`);
  const params = new URLSearchParams({
    issue_date_time: new Date().toISOString(),
    journey_date_time: `${journey_date}, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase()}`,
    train_name_number: train_data.rows[0]?.name || 'No name available',
    from_station: route_data.rows[0]?.source_station,
    to_station: route_data.rows[0]?.destination_station,
    class_name: seat_class,
    // coach_name:
    no_of_seats: seat_ids.length.toString(),
    fare: amount.toString(),
    vat: CalculateVat(amount, seat_class).toString(),
    service_charge: '20',
    total_fare: (Number(amount) + CalculateVat(amount, seat_class) + 20).toString(),


    // passenger info:
    passenger_name: passenger_data.rows[0]?.full_name,
    identification_type: 'NID',
    identification_number: passenger_data.rows[0]?.identification_number,
    mobile_number: passenger_data.rows[0]?.phone,
    pnr_number: tran_id
  });

  console.log(params);

  res.redirect(`${frontend_url}/download-ticket?${params.toString()}`);
});


async function getSSLCommerzLink(passenger_id, price, seats, route_id, details_string) {
  const passengerData = await pool.query(
    `select * from get_passenger_details($1)`,
    [parseInt(passenger_id)]
  )

  const passenger = passengerData.rows[0];
  console.log(passenger);
  let seat_string = '';
  for (const seat of seats) {
    seat_string = seat_string.concat(seat);
    seat_string = seat_string.concat(' ');
  }
  const data = {
    total_amount: price,
    currency: 'BDT',
    tran_id: generateRandId(),
    success_url: `${backend_url}/service/buy/confirmed-redirect`,
    fail_url: `${backend_url}/`,
    cancel_url: `${backend_url}/`,
    ipn_url: `${backend_url}/`,

    product_name: 'E-ticket',
    product_category: 'Document',
    product_profile: 'general',

    cus_name: passenger.first_name + ' ' + passenger.last_name,
    cus_email: passenger.email,
    cus_phone: passenger.phone,

    shipping_method: 'Downloadable',
    ship_name: 'Ship Name',
    ship_add1: 'Dhaka',
    ship_city: 'Dhaka',
    ship_postcode: 1000,
    ship_country: 'Bangladesh',

    value_a: passenger_id,
    value_b: route_id,
    value_c: details_string,
    value_d: seat_string,
  };

  try {
    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    const apiResponse = await sslcz.init(data);
    let GatewayPageURL = apiResponse.GatewayPageURL;
    return GatewayPageURL;
  } catch (err) {
    console.error('SSL Init Error:', err);
    return null;
  }
}


router.post('/buy', authentication, async (req, res) => {
  const { route_id, journey_date, seats, seat_class, train_id } = req.body;
  const passenger_id = req.user.id;

  const route_schedule = await pool.query(
    `SELECT * from get_journey_times($1, $2)`,
    [parseInt(route_id), train_id]
  )
  const departure_time = route_schedule.rows[0].departure_time;
  const arrival_time = route_schedule.rows[0].arrival_time;

  const details_string = `${journey_date},${seat_class},${train_id},${departure_time},${arrival_time}`;
  console.log('buy hit');
  console.log(passenger_id);

  // console.log(req.body);

  const oneSeatPrice = await pool.query(
    `SELECT get_route_price($1, $2)`,
    [parseInt(route_id), seat_class]
  );

  const totalPrice = oneSeatPrice.rows[0].get_route_price * seats.length;
  console.log('Total price:', totalPrice);

  const GatewayPageURL = await getSSLCommerzLink(passenger_id, totalPrice, seats, route_id, details_string);
  if (GatewayPageURL == null) {
    return res.status(500).json({ url: null });
  }

  return res.status(200).json({ url: GatewayPageURL });
});

router.post('/search', authentication, async (req, res) => { // Apply the 'authentication' middleware here
  let { source_station, destination_station, journey_date } = req.body;
  console.log('search hit');

  try {
    let routeData = await pool.query(
      `select * from get_route_info($1, $2)`,
      [source_station.trim(), destination_station.trim()]
    );
    if (routeData.rows.length == 0) {
      return res.status(404).json({ message: 'Route not found\n' });
    }

    route_id = routeData.rows[0].route_id;
    console.log(route_id);

    const available_seats = await pool.query(
      `select * from get_available_seats_by_route($1, $2)`,
      [route_id, journey_date]
    );

    return res.status(200).json({
      message: 'the following seats found...', journey_date: journey_date,
      route_id: route_id, trains: available_seats.rows[0].get_available_seats_by_route.trains
    });
  } catch (err) {
    console.error('Error in /search endpoint:', err); // Log the actual error for debugging
    return res.status(500).json({ message: 'Server error while searching for tickets' });
  }
});


router.post('/train-route-details', async (req, res) => {
  // Access train_id and train_name from req.body for POST requests
  let { train_id, train_name } = req.body;
  console.log("hit route details");

  try {
    const stationsData = await pool.query(`SELECT * FROM get_train_schedule($1,$2)`, [train_id, train_name]);
    return res.status(200).json(stationsData.rows);
  } catch (err) {
    return res.status(500).json({ message: 'Server error while searching Details' });
  }
});

router.get('/stations', async (req, res) => {
  try {
    const response = await pool.query(`SELECT name FROM stations`);
    const stations = response.rows;
    res.status(200).json({ stations, status: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch stations', error: error.message });
  }
});

module.exports = router;