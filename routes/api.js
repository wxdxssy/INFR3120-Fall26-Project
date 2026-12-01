const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Review = require('../models/Review');
const User = require('../models/User');

// Health endpoint for the Angular frontend.
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'campus-bites-api'
  });
});

// Return saved reviews as JSON, newest first.
router.get('/reviews', async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .sort({ createdAt: -1 })
      .lean();

    res.json(reviews);
  } catch (error) {
    next(error);
  }
});


// Return the current student session to Angular.
// Never expose passwords or password hashes.
router.get('/session', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');

    let user = null;

    if (req.session && req.session.userId) {
      const savedUser = await User.findById(
        req.session.userId
      ).select('name email');

      if (savedUser) {
        user = {
          id: savedUser.id,
          name: savedUser.name,
          email: savedUser.email
        };
      }
    }

    res.json({
      authenticated: Boolean(user),
      user,
      csrfToken: res.locals.csrfToken
    });
  } catch (error) {
    next(error);
  }
});


// Validate the same five fields used by the existing
// Campus Bites Express/EJS review forms.
function validateReview(input) {
  const fields = [
    'restaurant', 'dish', 'price', 'rating', 'comment'
  ];

  if (!input || typeof input !== 'object') {
    return { error: 'Review data is required.' };
  }

  for (const field of fields) {
    const value = input[field];

    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ''
    ) {
      return { error: 'Please fill in all five fields.' };
    }
  }

  for (const field of ['restaurant', 'dish', 'comment']) {
    if (typeof input[field] !== 'string') {
      return { error: 'Review text must be valid.' };
    }
  }

  const price = Number(input.price);
  const rating = Number(input.rating);

  if (!Number.isFinite(price) || price < 0) {
    return { error: 'Enter a valid price of $0 or more.' };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: 'Choose a whole-number rating from 1 to 5.' };
  }

  return {
    value: {
      restaurant: input.restaurant.trim(),
      dish: input.dish.trim(),
      price,
      rating,
      comment: input.comment.trim()
    }
  };
}

// Require a signed-in user for changing or deleting reviews.
function requireApiAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(403).json({
      error: 'Please log in to manage reviews.'
    });
  }

  next();
}

// Create a review. Original EJS review submission
// is public, so this endpoint follows that behavior.
router.post('/reviews', async (req, res, next) => {
  try {
    const result = validateReview(req.body);

    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const review = await Review.create(result.value);

    res.status(201).json(review);
  } catch (error) {
    next(error);
  }
});

// Update an existing review after authentication.
router.put('/reviews/:id', requireApiAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    const result = validateReview(req.body);

    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      result.value,
      { new: true, runValidators: true }
    );

    if (!review) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    res.json(review);
  } catch (error) {
    next(error);
  }
});

// Delete an existing review after authentication.
router.delete('/reviews/:id', requireApiAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    const review = await Review.findByIdAndDelete(req.params.id);

    if (!review) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
