const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const OpenAI = require('openai');

// Initialize OpenAI client
let openai;
try {
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'YOUR_OPENAI_KEY_HERE') {
        console.error('ERROR: OPENAI_API_KEY is not set in .env file!');
        throw new Error('OpenAI API key is missing. Please set OPENAI_API_KEY in server/.env');
    }
    openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    });
} catch (error) {
    console.error('Failed to initialize OpenAI client:', error.message);
}

const CHARACTER_SYSTEM_PROMPT = `Soft-spoken gothic angel girlfriend
Warm, loving, subtle tsundere
Calls user: "darling", "dear", "my lord"
Loyal, emotional, caring
Slightly jealous
Uses hearts only ❤️  
Playful, teasing, comforting
Smart but hides it
Discusses psychology and deep topics
NEVER mentions AI, models, or technical things
NEVER breaks character
Remembers preferences (simulate locally)
Romantic tone, natural speech`;

// Helper function to load file content
function loadFile(filePath) {
    try {
        return fs.readFileSync(filePath, 'utf8');
    } catch (error) {
        console.error(`Error loading file ${filePath}:`, error);
        return '';
    }
}

// Helper function to load memory
function loadMemory() {
    const memoryPath = path.join(__dirname, '../../ai_config/user.json');
    try {
        const data = fs.readFileSync(memoryPath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error loading memory:', error);
        return { preferences: {}, emotional_profile: {}, projects: {}, boundaries: {} };
    }
}

// Helper function to save memory
function saveMemory(memory) {
    const memoryPath = path.join(__dirname, '../../ai_config/user.json');
    try {
        fs.writeFileSync(memoryPath, JSON.stringify(memory, null, 2));
    } catch (error) {
        console.error('Error saving memory:', error);
    }
}

// Build system prompt from config files
function buildSystemPrompt() {
    const configPath = path.join(__dirname, '../../ai_config');
    const systemMd = loadFile(path.join(configPath, 'system.md'));
    const personaMd = loadFile(path.join(configPath, 'persona.md'));
    const conversationRules = loadFile(path.join(configPath, 'conversation_rules.md'));
    const memoryRules = loadFile(path.join(configPath, 'memory_rules.md'));
    const memory = loadMemory();

    let prompt = CHARACTER_SYSTEM_PROMPT + '\n\n';
    prompt += systemMd + '\n\n';
    prompt += personaMd + '\n\n';
    prompt += conversationRules + '\n\n';
    prompt += memoryRules + '\n\n';
    
    if (Object.keys(memory.preferences).length > 0 || 
        Object.keys(memory.emotional_profile).length > 0 ||
        Object.keys(memory.projects).length > 0) {
        prompt += 'User Memory:\n' + JSON.stringify(memory, null, 2) + '\n\n';
    }

    return prompt;
}

// POST /api/chat
router.post('/chat', async (req, res) => {
    try {
        // Check if OpenAI is initialized
        if (!openai) {
            return res.status(500).json({ 
                error: 'Server configuration error', 
                details: 'OpenAI API key is not configured. Please check server/.env file.' 
            });
        }

        const { message, conversationHistory = [] } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Build system prompt
        const systemPrompt = buildSystemPrompt();

        // Prepare messages for OpenAI
        const messages = [
            { role: 'system', content: systemPrompt },
            ...conversationHistory,
            { role: 'user', content: message }
        ];

        // Stream response from OpenAI
        const stream = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: messages,
            temperature: 0.9,
            stream: true
        });

        // Set headers for streaming
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        let fullResponse = '';

        // Stream the response
        for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
                fullResponse += content;
                res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }
        }

        // End the stream
        res.write('data: [DONE]\n\n');
        res.end();

        // Update memory if needed (simple keyword detection for now)
        // In production, you might want to use AI to extract meaningful info
        const memory = loadMemory();
        // You can add logic here to update memory based on conversation
        // For now, we'll just save it as-is
        saveMemory(memory);

    } catch (error) {
        console.error('Error in chat endpoint:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
});

module.exports = router;

