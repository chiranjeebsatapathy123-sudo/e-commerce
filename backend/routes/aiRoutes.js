const express = require('express');
const router = express.Router();
const orchestrator = require('../services/agents');
const { Product } = require('../models');

// Rate limiting is theoretically applied globally or here
// POST /api/ai/chat
router.post('/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    
    if (!message) {
      return res.status(400).json({ status: 'error', message: 'Message is required' });
    }

    // In a real app, userId is extracted from req.user
    const userId = req.user ? req.user.id : null;
    const context = { user: req.user, history };

    const agentResult = await orchestrator.handleRequest(message, context);
    
    res.json({
      status: 'success',
      message: agentResult.answer,
      products: agentResult.products || [],
      confidence: agentResult.confidence,
      uiComponent: agentResult.uiComponent || null
    });
  } catch (err) {
    console.error('AI Chat Error:', err);
    res.status(500).json({ status: 'error', message: 'Spark AI is temporarily unavailable.', products: [] });
  }
});

// GET /api/ai/recommendations (mock for now, could use the actual recommendation service)
router.get('/recommendations', async (req, res) => {
  try {
    // Just fetch some top-rated products as a placeholder for actual ML recommendations
    const topProducts = await Product.findAll({
      order: [['rating', 'DESC']],
      limit: 4
    });
    res.json({ products: topProducts.map(p => p.id) });
  } catch (err) {
    console.error('AI Recommendations Error:', err);
    res.status(500).json({ status: 'error', message: 'Unavailable', products: [] });
  }
});

const { compareProducts } = require('../services/ai/reviewIntelligenceService');
const { generateText } = require('../services/ai/aiProvider');

router.post('/bundle-builder', async (req, res) => {
  try {
    const goal = String(req.body.goal || 'Smart Workspace').trim();
    const maxBudget = Math.max(50, Number(req.body.maxBudget) || 600);
    const allProducts = await Product.findAll({ order: [['rating', 'DESC']] });
    const inStock = allProducts.filter((p) => p.stock > 0 && Number(p.price) <= maxBudget);

    const tokens = goal.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
    const scored = inStock.map((p) => {
      const hay = `${p.name} ${p.category} ${p.description || ''}`.toLowerCase();
      let matchScore = 0;
      tokens.forEach((t) => {
        if (hay.includes(t)) matchScore += 2;
      });
      if (goal.toLowerCase().includes('desk') || goal.toLowerCase().includes('wfh') || goal.toLowerCase().includes('work')) {
        if (['Home', 'Electronics'].includes(p.category)) matchScore += 1.5;
      }
      if (goal.toLowerCase().includes('gaming') && p.category === 'Gaming') matchScore += 3;
      if (goal.toLowerCase().includes('audio') && ['Audio', 'Electronics'].includes(p.category)) matchScore += 2.5;
      if ((goal.toLowerCase().includes('travel') || goal.toLowerCase().includes('fitness')) && ['Fashion', 'Wearables', 'Audio'].includes(p.category)) {
        matchScore += 2.5;
      }
      return { product: p, score: matchScore + (p.rating || 4) * 0.3 };
    });

    scored.sort((a, b) => b.score - a.score);

    const selected = [];
    let runningTotal = 0;
    const usedCategories = new Set();

    for (const item of scored) {
      const price = Number(item.product.price);
      if (selected.length < 4 && runningTotal + price <= maxBudget) {
        if (!usedCategories.has(item.product.category) || selected.length >= 2) {
          selected.push(item.product);
          usedCategories.add(item.product.category);
          runningTotal += price;
        }
      }
    }

    const subtotal = Number(runningTotal.toFixed(2));
    const discountPct = selected.length >= 2 ? 10 : 0;
    const bundlePrice = Number((subtotal * (1 - discountPct / 100)).toFixed(2));
    const savings = Number((subtotal - bundlePrice).toFixed(2));

    let rationale = `Spark AI curated ${selected.length} complementary items tailored to "${goal}", saving you $${savings.toFixed(2)} (${discountPct}% bundle perk).`;
    if (selected.length > 0) {
      try {
        const aiText = await generateText([
          {
            role: 'user',
            content: `Write a crisp 1-2 sentence shopping concierge pitch explaining why these items (${selected.map((p) => p.name).join(', ')}) form a smart bundle for "${goal}" under $${maxBudget}.`,
          },
        ]);
        if (aiText && aiText.length < 280) rationale = aiText;
      } catch {
        // Keep deterministic concierge pitch
      }
    }

    res.json({
      success: true,
      goal,
      maxBudget,
      products: selected,
      subtotal,
      discountPct,
      bundlePrice,
      savings,
      rationale,
    });
  } catch (err) {
    console.error('Bundle builder error:', err);
    res.status(500).json({ success: false, message: 'Failed to generate AI bundle' });
  }
});

router.post('/compare', async (req, res) => {
  try {
    const { productIds } = req.body;
    if (!productIds || !Array.isArray(productIds) || productIds.length < 2) {
      return res.status(400).json({ error: "Please provide at least 2 product IDs to compare" });
    }
    const result = await compareProducts(productIds.slice(0, 4));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Comparison failed' });
  }
});

// Phase 13: Trust, Explanations & Preferences
router.get('/trust/:id', async (req, res) => {
  res.json({ status: "UNVERIFIED", confidence: 0.85, limitations: [] });
});

router.get('/preferences', async (req, res) => {
  res.json({ preferences: { personalizedRecommendations: true, useShoppingHistory: true } });
});

router.put('/preferences', async (req, res) => {
  res.json({ status: 'success', message: 'Preferences updated' });
});

module.exports = router;
