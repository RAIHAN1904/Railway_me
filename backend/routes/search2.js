
const express = require('express');
const router = express.Router();
const pool = require("./db").default;
const { randomUUID } = require('crypto');
const axios = require('axios');

router.get('/:id', async (req, res) => {
  const passengerId = req.params.id;
  console.log(passengerId);
  try {
    // Fetch data (maybe from database)
    const result = await pool.query('SELECT * FROM get_passenger_journey_details($1)', [passengerId]);

    // Send data back
   // console.log(result.rows);
    res.json(result.rows); // ✅ this is what the client will receive in response.data
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


router.get('/upcoming/:id', async (req, res) => {
  const passengerId = req.params.id;
  console.log(passengerId);
  try {
    // Fetch data (maybe from database)
    const result = await pool.query('SELECT * FROM get_passenger_upcoming_journeys($1)', [passengerId]);

    // Send data back
   // console.log(result.rows);
    res.json(result.rows); // ✅ this is what the client will receive in response.data
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
GEMINI_API_KEY = "AIzaSyChOt274spkUyYAi8XuxvyuiR3xAiDa9gs"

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
              text: `Translate the following words into Bangla and return only the translated words as a 
              comma-separated string, without any explanations or additional text: ${wordsString}`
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
  console.log(words);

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



module.exports = router;