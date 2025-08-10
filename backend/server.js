require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const multer = require('multer');
const axios = require('axios');
const auth = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const Prediction = require('./models/Prediction'); // <--- ADD THIS LINE
// const path = require('path'); // Only needed if you use path.join for static files
const FormData = require('form-data');
const predictionRoutes = require('./routes/predictionRoutes'); // <--- ADD THIS LINE

const app = express();
const port = process.env.PORT || 5000;

const ML_API_URL = process.env.ML_API_URL || 'http://localhost:5001';

// --- Middleware ---
app.use(cors());
app.use(express.json());

// Multer setup
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// --- Database Connection (MongoDB) ---
const uri = process.env.MONGODB_URI;

mongoose.connect(uri)
    .then(() => console.log('MongoDB connection established successfully'))
    .catch(err => console.error('MongoDB connection error:', err));

// --- Serve Static Files ---
app.use(express.static('../frontend'));

// --- API Routes ---
app.get('/', (req, res) => {
    res.sendFile('index.html', { root: '../frontend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/predictions', predictionRoutes); // <--- ADD THIS LINE

app.post('/upload-image', auth, upload.single('image'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No image file uploaded.' });
    }

    try {
        const formData = new FormData();
        formData.append('file', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype,
        });

        console.log(`Forwarding image to ML API at: ${ML_API_URL}/predict/`);

        const mlResponse = await axios.post(`${ML_API_URL}/predict/`, formData, {
            headers: formData.getHeaders(),
        });

        // --- START ADDITION: Save the prediction to the database ---
        const { predicted_class, confidence } = mlResponse.data; // Assuming ML API returns these
        const userId = req.user; // User ID is available from the 'auth' middleware

        const newPrediction = new Prediction({
            userId: userId,
            originalFileName: req.file.originalname,
            predictedClass: predicted_class,
            confidence: confidence
        });

        await newPrediction.save(); // Save the prediction to MongoDB
        console.log('Prediction saved to DB:', newPrediction);
        // --- END ADDITION ---

        res.json({
            message: 'Image processed successfully by ML API and prediction saved!', // Updated message
            prediction_result: mlResponse.data
        });

    } catch (error) {
        console.error('Error processing image or saving prediction:', error.message);
        if (error.response) {
            console.error('ML API Response Data:', error.response.data);
            console.error('ML API Response Status:', error.response.status);
        }
        res.status(500).json({
            message: 'Failed to get prediction from ML API or save to DB',
            error: error.message,
            mlApiError: error.response ? error.response.data : 'No specific ML API error response'
        });
    }
});

// --- Start the Server ---
app.listen(port, () => {
    console.log(`Server is running on port: ${port}`);
    console.log(`Access at http://localhost:${port}`);
});