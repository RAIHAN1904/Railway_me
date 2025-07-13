
// service/**
const express = require('express');
const router = express.Router();
const pool = require("./db").default;  
const { randomUUID } = require('crypto');
const axios = require('axios');

// Import your auth middleware
const auth = require('../middleware/auth');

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


function formatTimeToHourMinute(timeString) {
  if (!timeString) return '';

  // Split time by colon (e.g., "17:00:00" => ["17", "00", "00"])
  const [hour, minute] = timeString.split(':');
  
  // Return formatted time (e.g., "17:00")
  return `${hour}:${minute}`;
}


router.post('/buy/confirmed-redirect', async (req, res) => {
  const { val_id, amount, value_a, value_b, value_c, value_d, tran_id } = req.body;
  let [journey_date, seat_class, fromStation, toStation, train_name, train_id, 
    journey_duration, departure_time] = value_c.split(',');

  if (!val_id) {
    return res.status(400).send('val_id missing');
  }

  // verify payment from sslcommerz:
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
  if(paymentData.statues != 'VALID') {
    return res.status(400).json({ message: 'payment not verified' });
  }

  const passenger_id = value_a, route_id = value_b, seat_string = value_d;
  const seat_ids = seat_string.split(' ').map(Number);

  const passenger = await pool.query(`SELECT
    INITCAP(first_name) || ' ' || INITCAP(last_name) AS full_name,
    identification_number,phone
    FROM passengers
    WHERE passenger_id = $1`,[parseInt(value_a)]);
  const passengerData = passenger.rows[0];
  const fullName = passengerData.full_name;
  const phone = passengerData.phone;
  const identificationNumber = passengerData.identification_number;
  
  const params = new URLSearchParams({
    val_id: val_id,
    ticket_price: amount,
    identificationNumber: identificationNumber,
    passenger_name: fullName,
    journey_date: journey_date,
    seat_string: value_d,
    fromStation: fromStation,
    toStation: toStation,
    train_name: train_name,
    train_id: train_id,
    journey_duration: journey_duration,
    seat_class:seat_class,
    departure_time: formatTimeToHourMinute(departure_time),
    phone: phone, 
    tran_id: tran_id
  });

  const data = await pool.query(
    `select * from book_multiple_seats_for_passenger($1::int[], $2::int, $3::date, $4::int, $5::varchar)`,
    [seat_ids, Number(route_id), journey_date, Number(passenger_id), tran_id]
  );
  
  res.redirect(`${frontend_url}/payment-confirmation?${params.toString()}`);
});


// router.post('/buy/confirmed', async (req, res) => {
//   const { val_id } = req.body;
//   console.log('confirm hit');
//   try {
//     const response = await axios.get(
//       `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`,
//       {
//         params: {
//           val_id,
//           store_id: store_id,
//           store_passwd: store_passwd,
//           v: 1,
//           format: 'json'
//         }
//       }
//     );

//     const paymentData = response.data;

//     if (paymentData.status === 'VALID') {
      
//       console.log('valid hit');
//       const passenger_id = paymentData.value_a;  // Changed from paymentData.passenger_id
//       const route_id = paymentData.value_b;      // Changed from paymentData.route_id  
//       const journey_date = paymentData.value_c;
//       const seat_string = paymentData.value_d;
//       console.log(seat_string);

//       const seat_ids = seat_string.split(' ').map(Number);
//       console.log(seat_ids);

//       const data = await pool.query(
//         `select * from book_multiple_seats_for_passenger($1::int[], $2::int, $3::date, $4::int)`,
//         [seat_ids, route_id, journey_date, passenger_id]
//       );
//       console.log(data.rows);
//       // return res.send('Payment confirmed and seats booked successfully!');
//       return res.status(200).json({ message: 'tickets booked', tickets: data.rows[0] });
//     } else {
//       return res.status(400).send('Payment validation failed');
//     }

//   } catch (err) {
//     console.error('Validation error:', err);
//     return res.status(500).send('Internal Server Error during validation');
//   }
// });


async function getSSLCommerzLink(passenger_id, price, seats, route_id, alldata) {
  const passengerData = await pool.query(
    `select * from get_passenger_details($1)`,
    [parseInt(passenger_id)]
  )

  const passenger = passengerData.rows[0]; 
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
    cus_name: passenger.first_name + ' ' + passenger.last_name,
    cus_email: passenger.email,
    cus_phone: passenger.phone,
    value_a: passenger_id,
    value_b: route_id,
    value_c: alldata,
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


router.post('/buy', async (req, res) => {
  let { passenger_id, route_id, journey_date, seats, seat_class, fromStation, toStation, train_name, train_id, journey_duration, departure_time } = req.body;
  let detailsString = `${journey_date},${seat_class},${fromStation},${toStation},${train_name},${train_id},${journey_duration},${departure_time}`;

  const oneSeatPrice = await pool.query(
    `SELECT get_route_price($1, $2)`,
    [parseInt(route_id), seat_class]
  );

  const totalPrice = oneSeatPrice.rows[0].get_route_price * seats.length;
  console.log('Total price:', totalPrice);

  const GatewayPageURL = await getSSLCommerzLink(passenger_id, totalPrice, seats, route_id, detailsString);

  if(GatewayPageURL == null) {
    return res.status(500).json({ message: 'Payment initiation failed' });
  }

  return res.status(200).json({ message: 'Success', url: GatewayPageURL });
});

router.post('/search', auth, async (req, res) => { // Apply the 'auth' middleware here
    let { source_station, destination_station, journey_date } = req.body;
    console.log('search hit');

    try {
        let routeData = await pool.query(
            `select * from get_route_info($1, $2)`,
            [source_station.trim(), destination_station.trim()]
        );
        if(routeData.rows.length == 0) {
            return res.status(404).json({message: 'Route not found\n'});
        }

        route_id = routeData.rows[0].route_id;

        const available_seats = await pool.query(
            `select * from get_available_seats_by_route($1, $2)`,
            [route_id, journey_date]
        );

        return res.status(200).json({ message: 'the following seats found...', journey_date: journey_date, 
            route_id: route_id, trains: available_seats.rows[0].get_available_seats_by_route.trains});
    } catch (err) {
        console.error('Error in /search endpoint:', err); // Log the actual error for debugging
        return res.status(500).json({ message: 'Server error while searching for tickets' });
    }
});


router.post('/train-route-details', async (req, res) => {
  // Access train_id and train_name from req.body for POST requests
  let { train_id, train_name } = req.body;
  console.log("hit route details");

  try{
      const stationsData = await pool.query(`SELECT * FROM get_train_schedule($1,$2)`,[train_id,train_name]); 
      return res.status(200).json(stationsData.rows);
  }catch(err){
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