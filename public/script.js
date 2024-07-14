function calculateEinsteinRequests(usageType, wordCount) {
    const multipliers = {
        "Starter": 7,
        "Standard": 10
    };
    
    const apiCallSizeFactor = Math.ceil(wordCount / 1500);
    const einsteinRequests = apiCallSizeFactor * multipliers[usageType];
    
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
        resultTextElement.textContent = `This API call will consume ${einsteinRequests} Einstein Requests.`;
    }
}

document.getElementById('usageType').addEventListener('change', updateResult);
document.getElementById('wordCount').addEventListener('input', updateResult);

// Initial calculation
updateResult();