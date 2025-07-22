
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


function generateRandId() {
  return randomUUID().slice(0, 8).toUpperCase();
}

async function translateWords(words) {
  if (!Array.isArray(words) || words.length === 0) {
    throw new Error('Input must be a non-empty array of words');
  }

  const validWords = words.filter(word => {
    const stringWord = String(word); // Convert to string
    return stringWord.trim() !== '';
  });

  if (validWords.length === 0) {
    console.warn("No translatable words found after processing input array.");
    return words.map(() => ''); // Return an array of empty strings for original input
  }

  // Use a distinct, unlikely separator for joining to prevent issues with commas in original text.
  // Then instruct the model to use the same separator for its output.
  const customSeparator = "###SEP###"; // A unique string unlikely to appear in natural text
  const wordsString = validWords.join(customSeparator);

  try {
    const response = await axios.post(
      `${gemini_api_url}?key=${gemini_api_key}`,
      {
        contents: [
          {
            role: 'user',
            parts: [{
              text: `Translate the following items into Bengali (Bangla).
              Each item is separated by "${customSeparator}".
              Your response **must** maintain this exact separator between each translated item.
              Do **not** add any additional text, explanations, or numbers (like "1.", "2.").
              Do **not** use commas within any translated word or number.
              Do **not** include the original text in your response, only the translations.

              Items to translate:
              ${wordsString}`
            }]
          }
        ]
      }
    );

    const translatedString = response.data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Split using the custom separator
    const translatedWords = translatedString.split(customSeparator).map(word => word.trim());

    // Map the translated words back to the original `words` array,
    // handling cases where an original word was invalid or no translation was returned.
    const result = [];
    let translatedIndex = 0;
    for (const originalWord of words) {
      const processedOriginalWord = String(originalWord).trim();
      if (processedOriginalWord === '') {
        result.push(''); // Return empty string for truly empty original inputs
      } else if (translatedIndex < translatedWords.length) {
        result.push(translatedWords[translatedIndex]);
        translatedIndex++;
      } else {
        result.push('Translation not available'); // Fallback if translation is missing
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
  console.log('gemini translation hit.....');

  if (!Array.isArray(words) || words.length === 0) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'The "words" field must be a non-empty array'
    });
  }

  try {
    const translatedWords = await translateWords(words);
    res.json(translatedWords); 
  } catch (error) {
    console.error('Translation error:', error.message);
    res.status(500).json({ error: 'Error processing translations' });
  }
});


const CalculateVat = (amount, seatClass) => {
  const lowerSeatClass = seatClass.toLowerCase();

  let vatRate = 0;

  if (lowerSeatClass.includes('ac')) {
    vatRate = 0.15;
  } else if (lowerSeatClass.includes('f_birth') || lowerSeatClass.includes('f_chair') || lowerSeatClass.includes('f_seat')) {
    vatRate = 0.10;
  } else if (lowerSeatClass.includes('snigdha')) {
    vatRate = 0.075;
  } else if (lowerSeatClass.includes('shovan') || lowerSeatClass.includes('s_chair')) {
    vatRate = 0.05;
  } else {
    vatRate = 0;
  }

  return amount * vatRate;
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
  if (paymentData.status !== 'VALID') {
    return res.status(400).json({ message: 'payment not verified' });
  }

  const seat_ids = seat_string.split(' ').map(Number);

  const booking_data = await pool.query(
    `select * from book_multiple_seats_for_passenger($1::int[], $2::int, $3::date, $4::int, $5::text)`,
    [seat_ids, parseInt(route_id), journey_date, parseInt(passenger_id), tran_id]
  );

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

  const seat_data = await pool.query(
    `select * from get_seat_details($1::int[])`,
    [seat_ids]
  )

  // these data will be printed on the ticket. so include as much as possible,
  // use gemini api to translate:
  const journeyDateObj = new Date(journey_date);
  const now = new Date(); // current server time

  const departureTimeObj = new Date(`${journey_date}T${departure_time}`);
  const arrivalTimeObj = new Date(`${journey_date}T${arrival_time}`);
  let arrivalDateForRedirect = new Date(journeyDateObj); 
  if (arrivalTimeObj < departureTimeObj) {
    arrivalDateForRedirect.setDate(arrivalDateForRedirect.getDate() + 1); // Add one day
  }

  const formattedArrivalTime = arrivalTimeObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase();
  const formattedArrivalDate = arrivalDateForRedirect.toISOString().split('T')[0]; // YYYY-MM-DD
  const arrival_date_time = `${formattedArrivalDate} ${formattedArrivalTime}`;
  const service_charge = 20 * seat_ids.length;

  const params = new URLSearchParams({
    issue_date_time: `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase()}`,
    journey_date_time: `${journey_date} ${departureTimeObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase()}`,
    arrival_date_time: arrival_date_time,
    train_name_number: train_data.rows[0]?.name || 'No name available',
    from_station: route_data.rows[0]?.source_station,
    to_station: route_data.rows[0]?.destination_station,
    class_name: seat_class,

    no_of_seats: seat_ids.length.toString(),
    fare: amount.toString(),
    vat: CalculateVat(amount, seat_class).toString(),
    service_charge: service_charge.toString(),
    total_fare: (Number(amount) + CalculateVat(amount, seat_class) + Number(service_charge)).toString(),

    // passenger info:
    passenger_name: passenger_data.rows[0]?.full_name,
    identification_type: 'NID',
    identification_number: passenger_data.rows[0]?.identification_number,
    mobile_number: passenger_data.rows[0]?.phone
  });

  const keys = [];
  const values = [];

  for (const [key, value] of params.entries()) {
    keys.push(key);
    values.push(value);
  }

  const banglaTranslations = await translateWords(values);
  const translatedParams = [];
  let tIndex = 0;

  for (const key of keys) {
    const value = params.get(key);
    translatedParams.push(`${key}::${value},${banglaTranslations[tIndex++]}`);
  }
  translatedParams.push(`coach_seat_names::${seat_data.rows[0].get_seat_details}`);
  translatedParams.push(`pnr_number::${tran_id}`);


  // console.log('translated Params.............');
  // console.log(translatedParams);

  const translatedMap = {};
  for (const item of translatedParams) {
    // const [keyValue] = item.split(',');
    const [key, value] = item.split('::');
    translatedMap[key] = value;
  }

  // console.log('translated Map...............');
  // console.log(translatedMap);

  const insertQuery = `
    INSERT INTO tickets (
      pnr_number, issue_date_time, journey_date_time, arrival_date_time,
      train_name_number, from_station, to_station, class_name, no_of_seats,
      fare, vat, service_charge, total_fare,
      passenger_name, identification_type, identification_number, mobile_number, coach_seat_names
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
    RETURNING *;
  `;

  const insertValues = [
    translatedMap.pnr_number, translatedMap.issue_date_time,
    translatedMap.journey_date_time, translatedMap.arrival_date_time,
    translatedMap.train_name_number, translatedMap.from_station, translatedMap.to_station,
    translatedMap.class_name, translatedMap.no_of_seats,
    translatedMap.fare, translatedMap.vat, translatedMap.service_charge, translatedMap.total_fare,
    translatedMap.passenger_name, translatedMap.identification_type,
    translatedMap.identification_number, translatedMap.mobile_number,
    translatedMap.coach_seat_names
  ];

  // console.log(insertValues);

  await pool.query(insertQuery, insertValues);
  // console.log(`Ticket data for PNR ${tran_id} saved to database, including translated details.`);

  res.redirect(`${frontend_url}/download-ticket?pnr_number=${tran_id}`);
});


router.get('/ticket-details/:pnr_number', authentication, async (req, res) => {
  const { pnr_number } = req.params;
  console.log('ticket-details hit');

  try {
    const ticket_data_res = await pool.query(
      `SELECT * FROM tickets
       WHERE pnr_number = $1`,
      [pnr_number]
    );

    if (ticket_data_res.rows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found or unauthorized access.' });
    }

    // The 'translated_details' will be returned as a JavaScript object/array directly from JSONB
    const ticketData = ticket_data_res.rows[0];
    // console.log(ticketData);

    res.status(200).json(ticketData); // Send the structured translated data directly

  } catch (error) {
    console.error('Error fetching ticket details from DB:', error);
    res.status(500).json({ message: 'Server error while fetching ticket details.' });
  }
});


async function getSSLCommerzLink(passenger_id, price, seats, route_id, details_string) {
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


  const oneSeatPrice = await pool.query(
    `SELECT get_route_price($1, $2)`,
    [parseInt(route_id), seat_class]
  );

  const totalPrice = oneSeatPrice.rows[0].get_route_price * seats.length;

  const GatewayPageURL = await getSSLCommerzLink(passenger_id, totalPrice, seats, route_id, details_string);
  if (GatewayPageURL == null) {
    return res.status(500).json({ url: null });
  }

  return res.status(200).json({ url: GatewayPageURL });
});

router.post('/search', authentication, async (req, res) => { 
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

    const available_seats = await pool.query(
      // `select * from get_available_seats_by_route($1, $2)`,
      `select * from get_seats($1, $2)`,
      [route_id, journey_date]
    );

    // console.log(available_seats.rows[0]);

    return res.status(200).json({
      message: 'the following seats found...', journey_date: journey_date,
      route_id: route_id, trains: available_seats.rows[0].get_seats.trains
    });
  } catch (err) {
    console.error('Error in /search endpoint:', err); 
    return res.status(500).json({ message: 'Server error while searching for tickets' });
  }
});


router.post('/train-information', async (req, res) => {
  let { train_name } = req.body;
  console.log("train-information hit");

  try {
    const stationsData = await pool.query(`SELECT * FROM get_train_information($1)`,
      [train_name]);
    // console.log(stationsData.rows[0].get_train_information);
    return res.status(200).json(stationsData.rows[0].get_train_information);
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

router.get('/get-trains', async(req, res) => {
  try {
    const response = await pool.query(`select name from trains`);
    const trains = response.rows;
    // console.log(trains);
    return res.status(200).json({trains, status: true });

  } catch (error) {
    res.status(500).json({message: 'failed to fetch trains', status: false});
  }
});

module.exports = router;