function calculateEinsteinRequests(usageType, wordCount) {
    const tokensPerWord = 1 / 0.75;  // 1 token = 0.75 words
    const tokensPerRequest = 2000;   // Base tokens per X Einstein Requests
    const requestMultiplier = {
        "Starter": 7,
        "Standard": 10
    };

    const estimatedTokens = Math.ceil(wordCount * tokensPerWord);
    const multiplier = requestMultiplier[usageType];

    // Calculate the number of 2000-token chunks
    const chunks = Math.ceil(estimatedTokens / tokensPerRequest);

    // Calculate the Einstein Requests based on the number of chunks and the multiplier
    const einsteinRequests = chunks * multiplier;

    return einsteinRequests;
}

function updateResult() {
    const usageType = document.getElementById('usageType').value;
    const wordCount = parseInt(document.getElementById('wordCount').value);
    const resultTextElement = document.getElementById('resultText');
    
    if (isNaN(wordCount) || wordCount <= 0) {
        resultTextElement.textContent = "Please enter a valid positive number for word count.";
    } else {
        const einsteinRequests = calculateEinsteinRequests(usageType, wordCount);
        const estimatedTokens = Math.round(wordCount / 0.75);
        resultTextElement.innerHTML = `
            Estimated number of Tokens: ${estimatedTokens}<br>
            This API call will consume approximately ${einsteinRequests} Einstein Requests.
        `;
    }
}

document.getElementById('usageType').addEventListener('change', updateResult);
document.getElementById('wordCount').addEventListener('input', updateResult);

// Initial calculation
updateResult();