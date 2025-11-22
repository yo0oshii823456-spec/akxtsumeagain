// Get DOM elements
const messagesContainer = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');

// Conversation history for context
let conversationHistory = [];

// Function to add a message to the chat
function addMessage(text, isUser = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
    
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = 'message-bubble';
    
    const textP = document.createElement('p');
    textP.textContent = text;
    
    bubbleDiv.appendChild(textP);
    messageDiv.appendChild(bubbleDiv);
    messagesContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    return { div: messageDiv, p: textP };
}

// Function to send a message to the AI backend
async function sendMessage() {
    const messageText = messageInput.value.trim();
    
    if (messageText === '') {
        return;
    }
    
    // Add user message
    addMessage(messageText, true);
    conversationHistory.push({ role: 'user', content: messageText });
    
    // Clear input
    messageInput.value = '';
    
    // Disable input while waiting for response
    messageInput.disabled = true;
    sendButton.disabled = true;
    
    // Create AI message bubble for streaming
    const aiMessage = addMessage('', false);
    const aiTextElement = aiMessage.p;
    
    try {
        // Send request to backend
        const response = await fetch('http://localhost:3000/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: messageText,
                conversationHistory: conversationHistory.slice(-10) // Keep last 10 messages for context
            })
        });

        if (!response.ok) {
            throw new Error('Failed to get response from server');
        }

        // Stream the response
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullResponse = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') {
                        break;
                    }
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.content) {
                            fullResponse += parsed.content;
                            aiTextElement.textContent = fullResponse;
                            messagesContainer.scrollTop = messagesContainer.scrollHeight;
                        }
                    } catch (e) {
                        // Skip invalid JSON
                    }
                }
            }
        }

        // Add AI response to conversation history
        conversationHistory.push({ role: 'assistant', content: fullResponse });

    } catch (error) {
        console.error('Error:', error);
        let errorMsg = "I'm sorry, I couldn't connect to the server. ";
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            errorMsg += "Please make sure the server is running on port 3000. ";
            errorMsg += "Open a terminal in the 'server' folder and run: npm start";
        } else {
            errorMsg += error.message;
        }
        aiTextElement.textContent = errorMsg;
    } finally {
        // Re-enable input
        messageInput.disabled = false;
        sendButton.disabled = false;
        messageInput.focus();
    }
}

// Event listeners
sendButton.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

// Focus input on load
messageInput.focus();

// Add initial welcome message
setTimeout(() => {
    const welcomeMsg = "Hello, darling... I'm here with you now. ❤️";
    addMessage(welcomeMsg, false);
    conversationHistory.push({ role: 'assistant', content: welcomeMsg });
}, 500);

// Falling Petals Animation - New Function
function createPetal() {
    const petalsContainer = document.getElementById('petals');
    if (!petalsContainer) return;

    const petal = document.createElement('div');
    petal.className = 'petal';
    
    // Random starting position
    const startX = Math.random() * 100;
    petal.style.left = startX + '%';
    
    // Random animation duration (8-15 seconds)
    const duration = 8 + Math.random() * 7;
    petal.style.animationDuration = duration + 's';
    
    // Random delay
    petal.style.animationDelay = Math.random() * 2 + 's';
    
    // Random horizontal drift
    const drift = (Math.random() - 0.5) * 200;
    petal.style.setProperty('--drift', drift + 'px');
    
    petalsContainer.appendChild(petal);
    
    // Remove petal after animation completes
    setTimeout(() => {
        if (petal.parentNode) {
            petal.parentNode.removeChild(petal);
        }
    }, (duration + 2) * 1000);
}

// Initialize falling petals
function initPetals() {
    // Create initial petals
    for (let i = 0; i < 15; i++) {
        setTimeout(() => {
            createPetal();
        }, i * 300);
    }
    
    // Continuously create new petals
    setInterval(() => {
        createPetal();
    }, 800);
}

// Start petals animation when page loads
window.addEventListener('DOMContentLoaded', () => {
    initPetals();
});

