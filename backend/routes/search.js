
// service/search
const express = require('express');
const router = express.Router();
const pool = require("./db").default;  
const { randomUUID } = require('crypto');
const axios = require('axios');
GEMINI_API_KEY = "AIzaSyChOt274spkUyYAi8XuxvyuiR3xAiDa9gs"
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const SSLCommerzPayment = require('sslcommerz-lts');
const store_id = process.env.STORE_ID;
const store_passwd = process.env.STORE_PASSWORD;
const is_live = false; 

function generateRandId() {
  return randomUUID().slice(0, 8).toUpperCase();
}

// Common function to translate an array of words into Bangla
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
      `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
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

router.post('/buy/confirmed', async (req, res) => {
  const { val_id } = req.body;
  console.log('confirm hit');
  try {
    const response = await axios.get(
      `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`,
      {
        params: {
          val_id,
          store_id: store_id,
          store_passwd: store_passwd,
          v: 1,
          format: 'json'
        }
      }
    );

    const paymentData = response.data;

    if (paymentData.status === 'VALID') {
      
      console.log('valid hit');
      const passenger_id = paymentData.value_a;  // Changed from paymentData.passenger_id
      const route_id = paymentData.value_b;      // Changed from paymentData.route_id  
      const journey_date = paymentData.value_c;
      const seat_string = paymentData.value_d;
      console.log(seat_string);

      const seat_ids = seat_string.split(' ').map(Number);
      console.log(seat_ids);

      const data = await pool.query(
        `select * from book_multiple_seats_for_passenger($1::int[], $2::int, $3::date, $4::int)`,
        [seat_ids, route_id, journey_date, passenger_id]
      );
      console.log(data.rows);
      // return res.send('Payment confirmed and seats booked successfully!');
      return res.status(200).json({ message: 'tickets booked', tickets: data.rows[0] });
    } else {
      return res.status(400).send('Payment validation failed');
    }

  } catch (err) {
    console.error('Validation error:', err);
    return res.status(500).send('Internal Server Error during validation');
  }
});


async function getSSLCommerzLink(passenger_id, price, seats, route_id, journey_date) {
  const passengerData = await pool.query(
    `select * from get_passenger_details($1)`,
    [passenger_id]
  )
  const passenger = passengerData.rows[0];    
  let seat_string = '';
  for (const seat of seats) {
    seat_string = seat_string.concat(seat.seat_id);
    seat_string = seat_string.concat(' ');
  }

  const data = {
    total_amount: price,
    currency: 'BDT',
    tran_id: generateRandId(),
    success_url: 'http://localhost:8080/service/buy/confirmed',
    fail_url: 'http://localhost:8080/',
    cancel_url: 'http://localhost:8080/',
    ipn_url: 'http://localhost:8080/',
    shipping_method: 'Courier',
    product_name: 'description', 
    product_category: 'electronics',
    product_profile: 'none',
    cus_name: passenger.first_name + ' ' + passenger.last_name,
    cus_email: passenger.email,
    cus_add1: 'Dhaka',
    cus_add2: 'Dhaka',
    cus_city: 'Dhaka',
    cus_state: 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: passenger.phone,
    cus_fax: passenger.phone,
    ship_name: 'Ship Name',
    ship_add1: 'Dhaka',
    ship_add2: 'Dhaka',
    ship_city: 'Dhaka',
    ship_state: 'Dhaka',
    ship_postcode: 1000,
    ship_country: 'Bangladesh',
    value_a: passenger_id,
    value_b: route_id,
    value_c: journey_date,
    value_d: seat_string,
  };

  try {
    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    const apiResponse = await sslcz.init(data);

    let GatewayPageURL = await apiResponse.GatewayPageURL;
    return GatewayPageURL;
  } catch (err) {
    console.error('SSL Init Error:', err);
    return null;
  }
}

router.post('/search', async (req, res) => {
    let { source_station, destination_station, journey_date, ticket_class } = req.body;
    ticket_class = ticket_class.toLowerCase(); // search ticket works on lowercase.
    console.log('search hit');

    try {
        let routeData = await pool.query(
          `select * from get_route_info($1, $2)`,
          [source_station.trim(), destination_station.trim()]
        )
        if(routeData.rows.length == 0) {
          return res.status(404).json({message: 'Route not found\n'});
        }

        route_id = routeData.rows[0].route_id;

        const available_seats = await pool.query(
          `select * from search_all_seats_with_status_grouped($1, $2, $3)`,
          [route_id, journey_date, ticket_class]
        );

        return res.status(200).json({ message: 'the following seats found...', journey_date: journey_date, 
          route_id: route_id, trains: available_seats.rows[0].search_all_seats_with_status_grouped.trains});
    } catch (err) {
        return res.status(500).json({ message: 'Server error while searching for tickets' });
    }
});

router.post('/buy', async (req, res) => {
  let { passenger_id, route_id, journey_date, seats } = req.body;
  console.log('buy hit');
  console.log(passenger_id, route_id, journey_date, seats);

  let totalPrice = 0;
  for (const seat of seats) {
    const currentPrice = parseFloat(seat.price);
    totalPrice += currentPrice;
  }

  const GatewayPageURL = await getSSLCommerzLink(passenger_id, totalPrice, seats, route_id, journey_date);

  if(GatewayPageURL == null) {
    return res.status(500).json({ message: 'Payment initiation failed' });
  }

  return res.status(200).json({ message: 'Success', url: GatewayPageURL });
});

module.exports = router;