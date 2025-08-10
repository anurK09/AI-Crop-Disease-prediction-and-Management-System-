const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
    userId: { // Link to the user who made the prediction
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Refers to the 'User' model
        required: true
    },
    originalFileName: {
        type: String,
        required: true
    },
    predictedClass: { // The predicted disease name
        type: String,
        required: true
    },
    confidence: { // The confidence score of the prediction
        type: Number,
        required: true
    },
    // You could add more fields here if needed, e.g., imageUrl if storing images externally
}, {
    timestamps: true, // Adds createdAt and updatedAt fields automatically
});

const Prediction = mongoose.model('Prediction', predictionSchema);
module.exports = Prediction;