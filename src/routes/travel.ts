import express from 'express';
import travelService from '../services/travelServices.ts';

const router = express.Router();

router.post('/recommend', async (req, res) => {
    const { city, budget, days } = req.body;
    if (!city || !budget || !days) {
        return res.status(400).json({ 
            success: false,
            error: '缺少必要的参数: city, budget, days' 
        });
    }

    const result = await travelService.recommend(city, budget, days);
    return res.json(result)
});

router.post('/chat', (req, res) => {
    return res.json({
        msg: '聊天接口',
        timeStamp: new Date().toISOString()
    })
});

export default router;