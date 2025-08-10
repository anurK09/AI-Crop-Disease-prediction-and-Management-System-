const router = require('express').Router();
const auth = require('../middleware/auth'); // Auth middleware
const { upload, uploadImageAndPredict } = require('../controllers/predictionController'); // Prediction controller
const Prediction = require('../models/Prediction'); 


router.post('/upload', auth, upload.single('image'), uploadImageAndPredict);


router.get('/', auth, async (req, res) => {
    try {
        const predictions = await Prediction.find({ userId: req.user }).sort({ createdAt: -1 }); // Sort by newest first
        res.json(predictions);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error fetching predictions' });
    }
});

module.exports = router;

