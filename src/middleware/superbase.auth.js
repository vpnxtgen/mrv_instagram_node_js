// Import Express framework
const express = require('express');

// Create an Express application
const app = express();

// Import Node.js path module
const path = require('path');

// Load environment variables
require('dotenv').config({
    path: path.join(__dirname, '../.env')
});

// Import Supabase
const { createClient } = require('@supabase/supabase-js');

// Import lead route handler
const route_to_lead = require('../routes/leadRouter');

// Import Project route handler
const route_to_project = require('../routes/projectRouter');

// Create Express router
const router = express.Router();

// Supabase configuration
const supabaseUrl = process.env.SUPERBASE_BASE_URL;
const supabaseKey = process.env.SUPERBASE_SECRET_KEY;

//console.log('supabaseUrl****',process.env.SUPERBASE_BASE_URL);

// Validate Supabase environment variables
if (!supabaseUrl || !supabaseKey) {
    throw new Error(
        'Missing required Supabase env vars. Check your .env file.'
    );
}

// Initialize Supabase client
const supabase = createClient(
    supabaseUrl,
    supabaseKey
);


// Configure view engine
app.set('views engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// Attach Project routes
router.use('/',route_to_project(supabase));

// Attach lead routes
router.use('/', route_to_lead(supabase));


// Export router
module.exports = router;