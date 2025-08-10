const axios = require('axios');
const multer = require('multer'); // Multer needs to be initialized here or passed in
const Prediction = require('../models/Prediction'); // Assuming you'll create this later

// Configure Multer for in-memory storage. This will be used by the route.
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Define the URL of your FastAPI ML API
const ML_API_URL = process.env.ML_API_URL || 'http://localhost:5001';

// Controller function for handling image uploads and predictions
const uploadImageAndPredict = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No image file uploaded.' });
    }

    try {
        const formData = new FormData();
        formData.append('file', new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname);

        console.log(`Forwarding image to ML API at: ${ML_API_URL}/predict/`);

        const mlResponse = await axios.post(`${ML_API_URL}/predict/`, formData, {
            headers: {
                'Content-Type': `multipart/form-data; boundary=${formData._boundary}`
            }
        });

        // Optional: Save prediction to DB (requires Prediction model)
        // if (req.user) { // Assuming req.user is set by auth middleware
        //     const newPrediction = new Prediction({
        //         userId: req.user,
        //         originalFileName: req.file.originalname,
        //         prediction: mlResponse.data.predicted_class, // Adjust based on ML API exact output
        //         confidence: mlResponse.data.confidence,
        //         probabilities: mlResponse.data.probabilities // Save all if needed
        //     });
        //     await newPrediction.save();
        //     console.log('Prediction saved to DB for user:', req.user);
        // }

        res.json({
            message: 'Image processed successfully by ML API',
            prediction_result: mlResponse.data
        });

    } catch (error) {
        console.error('Error forwarding image to ML API:', error.message);
        if (error.response) {
            console.error('ML API Response Data:', error.response.data);
            console.error('ML API Response Status:', error.response.status);
        }
        res.status(500).json({
            message: 'Failed to get prediction from ML API',
            error: error.message,
            mlApiError: error.response ? error.response.data : 'No specific ML API error response'
        });
    }
};

// If you need other prediction-related logic (e.g., getting prediction history)
// const getPredictionHistory = async (req, res) => {
//     try {
//         const userId = req.user;
//         const history = await Prediction.find({ userId }).sort({ timestamp: -1 });
//         res.json(history);
//     } catch (error) {
//         res.status(500).json({ message: 'Error fetching history', error: error.message });
//     }
// };

module.exports = {
    upload, // Export multer upload instance
    uploadImageAndPredict,
    // getPredictionHistory // Export if implemented
};