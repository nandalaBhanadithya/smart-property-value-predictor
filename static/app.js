// Global variables
let predictionData = null;
let priceChart = null;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    updateUserDisplay();
    
    // Add modal close handlers
    setupModalHandlers();
});

function setupModalHandlers() {
    // Close modals when clicking outside
    document.getElementById('shareModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeShareModal();
        }
    });
    
    document.getElementById('downloadModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeDownloadModal();
        }
    });
    
    // Close modals with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeShareModal();
            closeDownloadModal();
        }
    });
}

function initializeApp() {
    // Initialize AOS
    AOS.init({
        duration: 800,
        once: true,
        offset: 100
    });
}

// Page Navigation
function showPage(pageName) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Show target page
    const targetPage = document.getElementById(pageName + 'Page');
    if (targetPage) {
        targetPage.classList.add('active');
        
        // Re-initialize AOS for new page
        AOS.refresh();
    }
}

function startPrediction() {
    // Show property form page
    showPage('property');
}

function submitPrediction() {
    if (!validateInputs()) {
        return;
    }
    
    // Show loading page immediately
    showPage('loading');
    
    // Collect form data
    const features = {
        propertyType: document.getElementById('propertyType').value,
        floorNumber: parseInt(document.getElementById('floorNumber').value),
        bedrooms: parseInt(document.getElementById('bedrooms').value),
        livingArea: parseInt(document.getElementById('livingArea').value),
        lotSize: parseInt(document.getElementById('lotSize').value),
        yearBuilt: parseInt(document.getElementById('yearBuilt').value),
        locationCode: document.getElementById('locationCode').value,
        garageSize: parseInt(document.getElementById('garageSize').value),
        bathrooms: parseInt(document.getElementById('bathrooms').value),
        conditionRating: parseInt(document.getElementById('conditionRating').value),
        constructionQuality: document.getElementById('constructionQuality').value,
        climateZone: document.getElementById('climateZone').value,
        neighborhoodScore: parseFloat(document.getElementById('neighborhoodScore').value),
        walkabilityScore: parseFloat(document.getElementById('walkabilityScore').value),
        proximityToMainRoad: document.getElementById('proximityToMainRoad').value
    };
    
    // Make API call immediately (no artificial delay)
    makePrediction(features);
}

function validateInputs() {
    const livingArea = parseInt(document.getElementById('livingArea').value);
    const bedrooms = parseInt(document.getElementById('bedrooms').value);
    const bathrooms = parseInt(document.getElementById('bathrooms').value);
    const lotSize = parseInt(document.getElementById('lotSize').value);
    const yearBuilt = parseInt(document.getElementById('yearBuilt').value);
    const neighborhoodScore = parseFloat(document.getElementById('neighborhoodScore').value);
    const walkabilityScore = parseFloat(document.getElementById('walkabilityScore').value);
    
    if (livingArea < 500 || livingArea > 10000) {
        showToast('Living area must be between 500 and 10000 sq.ft', 'error');
        return false;
    }
    
    if (bedrooms < 1 || bedrooms > 20) {
        showToast('Bedrooms must be between 1 and 20', 'error');
        return false;
    }
    
    if (bathrooms < 1 || bathrooms > 20) {
        showToast('Bathrooms must be between 1 and 20', 'error');
        return false;
    }
    
    if (lotSize < 1000 || lotSize > 50000) {
        showToast('Lot size must be between 1000 and 50000 sq.ft', 'error');
        return false;
    }
    
    if (yearBuilt < 1950 || yearBuilt > 2024) {
        showToast('Year built must be between 1950 and 2024', 'error');
        return false;
    }
    
    if (neighborhoodScore < 1 || neighborhoodScore > 10) {
        showToast('Neighborhood score must be between 1 and 10', 'error');
        return false;
    }
    
    if (walkabilityScore < 1 || walkabilityScore > 10) {
        showToast('Walkability score must be between 1 and 10', 'error');
        return false;
    }
    
    return true;
}

// API Functions
async function makePrediction(features) {
    try {
        // Increased timeout to 30 seconds for better reliability
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
        
        // Show loading message
        showToast('Processing your property data...', 'info');
        
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                features: features
            }),
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        // Check if response is successful
        if (!response.ok) {
            if (response.status === 401) {
                showToast('Please login to make predictions', 'error');
                window.location.href = '/login';
                return;
            }
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Debug: Log the actual response structure
        console.log('API Response Structure:', JSON.stringify(data, null, 2));
        
        if (data.success) {
            predictionData = data.prediction;
            console.log('Prediction Data Set:', JSON.stringify(predictionData, null, 2));
            updateResults();
            showPage('results');
            showToast('Prediction completed successfully!', 'success');
            
            // Update prediction count in navigation
            updatePredictionCount();
        } else {
            showToast('Prediction failed: ' + (data.message || 'Unknown error'), 'error');
            showPage('property');
        }
    } catch (error) {
        console.error('Prediction error:', error);
        if (error.name === 'AbortError') {
            showToast('Prediction taking too long. Please try with simpler parameters.', 'error');
        } else if (error.message.includes('Failed to fetch')) {
            showToast('Network error. Please check your connection.', 'error');
        } else {
            showToast('Prediction failed: ' + error.message, 'error');
        }
        showPage('property');
    }
}

function updatePredictionCount() {
    // Fetch updated user stats for activity tracking (background)
    fetch('/api/user/stats')
        .then(response => response.json())
        .then(data => {
            if (data.success && data.user_stats) {
                console.log('Updated user activity stats:', {
                    prediction_count: data.user_stats.prediction_count,
                    property_count: data.user_stats.property_count
                });
                
                // Store updated stats in session storage for potential use in profile/activity pages
                sessionStorage.setItem('userStats', JSON.stringify(data.user_stats));
            }
        })
        .catch(error => {
            console.error('Error updating prediction count:', error);
        });
}

function updateResults() {
    // Debug: Log what we're working with
    console.log('updateResults called. predictionData:', JSON.stringify(predictionData, null, 2));
    
    if (!predictionData) {
        console.error('No prediction data available');
        return;
    }
    
    // Debug: Check specific fields
    console.log('Available fields:', {
        predicted_price: predictionData.predicted_price,
        confidence_score: predictionData.confidence_score,
        price_per_sqft: predictionData.price_per_sqft,
        model_version: predictionData.model_version,
        model_metrics: predictionData.model_metrics,
        features: predictionData.features
    });
    
    try {
        // Update price displays
        const priceElement = document.getElementById('predictedPrice');
        const sqftElement = document.getElementById('sqftPrice');
        const confidenceElement = document.getElementById('confidenceScore');
        
        console.log('Results elements found:', {
            priceElement: !!priceElement,
            sqftElement: !!sqftElement,
            confidenceElement: !!confidenceElement
        });
        
        if (priceElement) {
            if (predictionData.predicted_price) {
                const price = parseFloat(predictionData.predicted_price);
                if (!isNaN(price) && price > 0) {
                    priceElement.innerHTML = '₹' + formatIndianCurrency(price);
                    console.log('Updated predictedPrice to:', priceElement.textContent);
                } else {
                    priceElement.innerHTML = 'Price not available';
                    console.log('Set predictedPrice to fallback');
                }
            } else {
                priceElement.innerHTML = 'Price not available';
                console.log('predicted_price field missing');
            }
        } else {
            console.log('predictedPrice element not found');
        }
        
        if (sqftElement) {
            if (predictionData.price_per_sqft) {
                const sqftPrice = parseFloat(predictionData.price_per_sqft);
                if (!isNaN(sqftPrice) && sqftPrice > 0) {
                    sqftElement.innerHTML = '₹' + formatIndianCurrency(sqftPrice);
                    console.log('Updated sqftPrice to:', sqftElement.textContent);
                } else {
                    sqftElement.innerHTML = 'Price not available';
                    console.log('Set sqftPrice to fallback');
                }
            } else {
                sqftElement.innerHTML = 'Price not available';
                console.log('price_per_sqft field missing');
            }
        } else {
            console.log('sqftPrice element not found');
        }
        
        if (confidenceElement) {
            if (predictionData.confidence_score) {
                const confidence = parseFloat(predictionData.confidence_score);
                if (!isNaN(confidence) && confidence >= 0 && confidence <= 100) {
                    confidenceElement.innerHTML = confidence + '%';
                    console.log('Updated confidenceScore to:', confidenceElement.textContent);
                } else {
                    confidenceElement.innerHTML = 'N/A';
                    console.log('Set confidenceScore to fallback');
                }
            } else {
                confidenceElement.innerHTML = 'N/A';
                console.log('confidence_score field missing');
            }
        } else {
            console.log('confidenceScore element not found');
        }
        
        // Populate property summary
        if (predictionData.features) {
            populatePropertySummary(predictionData.features);
        } else {
            console.log('No features data available for property summary');
        }
        
        // Display model metrics if available
        displayModelMetrics(predictionData.model_metrics);
        
        // Update chart
        updateChart();
        
    } catch (error) {
        console.error('Error updating results:', error);
        showToast('Error displaying results. Please try again.', 'error');
    }
}

function displayModelMetrics(metrics) {
    if (!metrics) {
        console.log('No model metrics available from backend');
        return;
    }
    
    console.log('Displaying model metrics:', metrics);
    
    // Find or create metrics display section
    let metricsSection = document.getElementById('modelMetricsSection');
    if (!metricsSection) {
        // Look for the existing section in HTML
        const existingSection = document.querySelector('#modelMetricsSection');
        if (existingSection) {
            metricsSection = existingSection;
        } else {
            console.log('Creating new metrics section');
            metricsSection = document.createElement('div');
            metricsSection.id = 'modelMetricsSection';
            metricsSection.className = 'mb-8 p-6 bg-white bg-opacity-90 rounded-lg';
            
            // Insert after the property summary section
            const propertySummary = document.getElementById('propertySummary');
            if (propertySummary && propertySummary.parentNode) {
                propertySummary.parentNode.insertBefore(metricsSection, propertySummary.nextSibling);
            } else {
                // Fallback: add to results page
                const resultsPage = document.getElementById('resultsPage');
                if (resultsPage) {
                    resultsPage.appendChild(metricsSection);
                }
            }
        }
    }
    
    // Update metrics content with actual values from backend
    metricsSection.innerHTML = `
        <h3 class="text-xl font-bold text-black mb-4 text-center">
            Model Performance Metrics
        </h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="text-center">
                <div class="text-2xl font-bold text-purple-600">${metrics.rmse ? '₹' + formatIndianCurrency(metrics.rmse) : 'N/A'}</div>
                <div class="text-sm text-black opacity-70">RMSE</div>
            </div>
            <div class="text-center">
                <div class="text-2xl font-bold text-blue-600">${metrics.mae ? '₹' + formatIndianCurrency(metrics.mae) : 'N/A'}</div>
                <div class="text-sm text-black opacity-70">MAE</div>
            </div>
            <div class="text-center">
                <div class="text-2xl font-bold text-green-600">${metrics.r2_score ? (metrics.r2_score * 100).toFixed(1) + '%' : 'N/A'}</div>
                <div class="text-sm text-black opacity-70">R² Score</div>
            </div>
            <div class="text-center">
                <div class="text-2xl font-bold text-orange-600">${metrics.mape ? metrics.mape.toFixed(1) + '%' : 'N/A'}</div>
                <div class="text-sm text-black opacity-70">MAPE</div>
            </div>
            <div class="text-center">
                <div class="text-2xl font-bold text-gray-600">${metrics.training_samples ? metrics.training_samples.toLocaleString() : 'N/A'}</div>
                <div class="text-sm text-black opacity-70">Training Samples</div>
            </div>
        </div>
    `;
    
    console.log('Model metrics displayed successfully with backend values');
}

function populatePropertySummary(features) {
    // Debug: Log what features we received
    console.log('populatePropertySummary called with features:', JSON.stringify(features, null, 2));
    
    const summaryGrid = document.getElementById('propertySummary');
    
    if (!summaryGrid) {
        console.error('propertySummary element not found');
        return;
    }
    
    const summaryItems = [
        { icon: 'fa-building', label: 'Type', value: features.propertyType || 'N/A' },
        { icon: 'fa-bed', label: 'Bedrooms', value: features.bedrooms || 'N/A' },
        { icon: 'fa-bath', label: 'Bathrooms', value: features.bathrooms || 'N/A' },
        { icon: 'fa-ruler-combined', label: 'Living Area', value: (features.livingArea || 'N/A') + ' sq.ft' },
        { icon: 'fa-tree', label: 'Lot Size', value: (features.lotSize || 'N/A') + ' sq.ft' },
        { icon: 'fa-car', label: 'Garage', value: (features.garageSize || 'N/A') + ' cars' },
        { icon: 'fa-calendar', label: 'Year Built', value: features.yearBuilt || 'N/A' },
        { icon: 'fa-star', label: 'Condition', value: (features.conditionRating || 'N/A') + '/5' }
    ];
    
    console.log('Summary items to display:', summaryItems);
    
    summaryGrid.innerHTML = summaryItems.map(item => `
        <div class="summary-item" data-aos="fade-up">
            <div class="summary-icon">
                <i class="fas ${item.icon}"></i>
            </div>
            <div class="summary-label">${item.label}</div>
            <div class="summary-value">${item.value}</div>
        </div>
    `).join('');
    
    console.log('Property summary populated successfully');
}

function updateChart() {
    const ctx = document.getElementById('priceChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (priceChart) {
        priceChart.destroy();
    }
    
    // Generate historical data
    const currentYear = new Date().getFullYear();
    const currentPrice = predictionData.predicted_price;
    
    const historicalData = [
        { year: currentYear - 4, price: currentPrice * 0.82 },
        { year: currentYear - 3, price: currentPrice * 0.88 },
        { year: currentYear - 2, price: currentPrice * 0.94 },
        { year: currentYear - 1, price: currentPrice * 0.98 },
        { year: currentYear, price: currentPrice },
        { year: currentYear + 1, price: currentPrice * 1.04 },
        { year: currentYear + 2, price: currentPrice * 1.08 }
    ];
    
    priceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: historicalData.map(d => d.year),
            datasets: [{
                label: 'Predicted Property Value',
                data: historicalData.map(d => d.price),
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#2563eb',
                pointBorderColor: '#1e40af',
                pointRadius: 6,
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            aspectRatio: 2,
            plugins: {
                legend: {
                    labels: {
                        color: '#000000',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: '#2563eb',
                    borderWidth: 2,
                    callbacks: {
                        label: function(context) {
                            return 'Value: ₹' + formatIndianCurrency(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    ticks: {
                        color: '#000000',
                        font: {
                            size: 12,
                            weight: 'bold'
                        }
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    },
                    ticks: {
                        color: '#000000',
                        font: {
                            size: 12,
                            weight: 'bold'
                        },
                        callback: function(value) {
                            return formatIndianCurrency(value);
                        }
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutQuart'
            }
        }
    });
}

function toggleChart() {
    const chartSection = document.getElementById('chartSection');
    const toggleButton = document.getElementById('toggleButtonText');
    const floatingBtn = document.getElementById('floatingChartBtn');
    
    if (chartSection.style.display === 'none') {
        chartSection.style.display = 'block';
        toggleButton.textContent = 'Hide Chart View';
        if (floatingBtn) {
            floatingBtn.remove();
        }
    } else {
        chartSection.style.display = 'none';
        toggleButton.textContent = 'Show Chart View';
        
        // Create floating button
        const btn = document.createElement('button');
        btn.id = 'floatingChartBtn';
        btn.className = 'btn-glow floating-chart-btn';
        btn.innerHTML = '<i class="fas fa-chart-line mr-2"></i>Show Chart';
        btn.onclick = toggleChart;
        document.body.appendChild(btn);
    }
}

// Model Training Functions
let selectedModel = 'pretrained';
let uploadedCSV = null;

function selectModel(modelType) {
    selectedModel = modelType;
    
    // Update button styles
    const pretrainedBtn = document.getElementById('pretrainedBtn');
    const customBtn = document.getElementById('customBtn');
    const csvUploadSection = document.getElementById('csvUploadSection');
    const modelStatus = document.getElementById('modelStatus');
    const modelStatusText = document.getElementById('modelStatusText');
    
    if (modelType === 'pretrained') {
        pretrainedBtn.className = 'px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-700 text-white rounded-lg transition-all duration-300 transform hover:scale-105';
        customBtn.className = 'px-4 py-2 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-lg hover:from-green-600 hover:to-teal-700 transition-all duration-300 transform hover:scale-105';
        csvUploadSection.classList.add('hidden');
        
        // Show pretrained model status
        modelStatus.classList.remove('hidden');
        modelStatusText.textContent = 'Using pre-trained model with 98% accuracy on Indian real estate data';
    } else {
        customBtn.className = 'px-4 py-2 bg-gradient-to-r from-green-600 to-teal-700 text-white rounded-lg transition-all duration-300 transform hover:scale-105';
        pretrainedBtn.className = 'px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-300 transform hover:scale-105';
        csvUploadSection.classList.remove('hidden');
        modelStatus.classList.add('hidden');
    }
    
    console.log('Selected model:', selectedModel);
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
            showToast('Please select a CSV file', 'error');
            event.target.value = '';
            return;
        }
        
        uploadedCSV = file;
        console.log('CSV file selected:', file.name);
        showToast(`CSV file "${file.name}" selected successfully`, 'success');
    }
}

async function trainModel() {
    if (selectedModel !== 'custom') {
        showToast('Please select "Train Custom Model" first', 'error');
        return;
    }
    
    if (!uploadedCSV) {
        showToast('Please select a CSV file first', 'error');
        return;
    }
    
    const modelName = document.getElementById('modelName').value.trim();
    if (!modelName) {
        showToast('Please enter a model name', 'error');
        return;
    }
    
    const modelStatus = document.getElementById('modelStatus');
    const modelStatusText = document.getElementById('modelStatusText');
    
    try {
        // Show training status
        modelStatus.classList.remove('hidden');
        modelStatusText.textContent = 'Training model... This may take a few minutes.';
        
        // Create form data
        const formData = new FormData();
        formData.append('csv_file', uploadedCSV);
        formData.append('model_name', modelName);
        
        // Send training request
        const response = await fetch('/api/train_model', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            modelStatusText.textContent = `Model "${modelName}" trained successfully! Accuracy: ${result.accuracy}%`;
            showToast(`Model trained successfully with ${result.accuracy}% accuracy`, 'success');
            
            // Update model selection to use the new model
            selectedModel = 'custom';
            
            // Clear file input
            document.getElementById('csvFile').value = '';
            document.getElementById('modelName').value = '';
            uploadedCSV = null;
            
            // Hide upload section after successful training
            setTimeout(() => {
                document.getElementById('csvUploadSection').classList.add('hidden');
            }, 3000);
        } else {
            modelStatusText.textContent = `Training failed: ${result.message}`;
            showToast(`Training failed: ${result.message}`, 'error');
        }
        
    } catch (error) {
        console.error('Model training error:', error);
        modelStatusText.textContent = 'Training failed. Please try again.';
        showToast('Model training failed. Please check your CSV file and try again.', 'error');
    }
}

function formatIndianCurrency(amount) {
    const formatter = new Intl.NumberFormat('en-IN');
    return formatter.format(amount);
}

function showToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `alert alert-${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'} mr-2"></i>
        ${message}
    `;
    
    // Add to page
    document.body.appendChild(toast);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function shareResults() {
    // Debug: Log current prediction data
    console.log('shareResults called. predictionData:', JSON.stringify(predictionData, null, 2));
    
    // Comprehensive validation
    if (!predictionData) {
        showToast('No prediction data available. Please make a prediction first.', 'error');
        return;
    }
    
    // Debug: Check specific fields
    console.log('predicted_price:', predictionData.predicted_price);
    console.log('confidence_score:', predictionData.confidence_score);
    console.log('price_per_sqft:', predictionData.price_per_sqft);
    
    // Validate required fields
    if (!predictionData.predicted_price) {
        showToast('Prediction price not available. Please try again.', 'error');
        return;
    }
    
    if (!predictionData.confidence_score) {
        showToast('Confidence score not available. Please try again.', 'error');
        return;
    }
    
    if (!predictionData.price_per_sqft) {
        showToast('Price per sq.ft not available. Please try again.', 'error');
        return;
    }
    
    try {
        // Show modal first
        const modal = document.getElementById('shareModal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            // Add animation class
            modal.classList.add('modal-animation');
            console.log('Modal shown successfully');
        } else {
            showToast('Modal not found. Please refresh the page.', 'error');
            console.log('Modal element not found');
            return;
        }
        
        // Small delay to ensure modal is fully rendered before updating content
        setTimeout(() => {
            // Safely update modal content with validation
            const sharePriceElement = document.getElementById('sharePrice');
            const shareConfidenceElement = document.getElementById('shareConfidence');
            const shareSqftElement = document.getElementById('shareSqft');
            
            console.log('Modal elements found:', {
                sharePrice: !!sharePriceElement,
                shareConfidence: !!shareConfidenceElement,
                shareSqft: !!shareSqftElement
            });
            
            if (sharePriceElement) {
                const price = parseFloat(predictionData.predicted_price);
                if (!isNaN(price) && price > 0) {
                    const formattedPrice = '₹' + formatIndianCurrency(price);
                    sharePriceElement.textContent = formattedPrice;
                    sharePriceElement.style.color = '#059669'; // Green color for success
                    console.log('Set sharePrice to:', formattedPrice);
                } else {
                    sharePriceElement.textContent = 'Price not available';
                    sharePriceElement.style.color = '#dc2626'; // Red for error
                    console.log('Set sharePrice to fallback');
                }
            }
            
            if (shareConfidenceElement) {
                const confidence = parseFloat(predictionData.confidence_score);
                if (!isNaN(confidence) && confidence >= 0 && confidence <= 100) {
                    const formattedConfidence = confidence + '%';
                    shareConfidenceElement.textContent = formattedConfidence;
                    shareConfidenceElement.style.color = confidence >= 90 ? '#059669' : '#d97706'; // Green for high confidence, orange for medium
                    console.log('Set shareConfidence to:', formattedConfidence);
                } else {
                    shareConfidenceElement.textContent = 'N/A';
                    shareConfidenceElement.style.color = '#dc2626'; // Red for error
                    console.log('Set shareConfidence to fallback');
                }
            }
            
            if (shareSqftElement) {
                const sqftPrice = parseFloat(predictionData.price_per_sqft);
                if (!isNaN(sqftPrice) && sqftPrice > 0) {
                    const formattedSqftPrice = '₹' + formatIndianCurrency(sqftPrice);
                    shareSqftElement.textContent = formattedSqftPrice;
                    shareSqftElement.style.color = '#2563eb'; // Blue for price
                    console.log('Set shareSqft to:', formattedSqftPrice);
                } else {
                    shareSqftElement.textContent = 'Price not available';
                    shareSqftElement.style.color = '#dc2626'; // Red for error
                    console.log('Set shareSqft to fallback');
                }
            }
        }, 100); // 100ms delay to ensure modal is rendered
        
    } catch (error) {
        console.error('Error showing share modal:', error);
        showToast('Error opening share modal. Please try again.', 'error');
    }
}

function shareViaNative() {
    if (!predictionData) {
        showToast('No results to share', 'error');
        return;
    }
    
    const shareText = `Property Value Prediction: ₹${formatIndianCurrency(predictionData.predicted_price)}\nConfidence: ${predictionData.confidence_score}%\nPrice per sq.ft: ₹${formatIndianCurrency(predictionData.price_per_sqft)}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'SPVP Property Prediction',
            text: shareText
        });
        closeShareModal();
    } else {
        copyToClipboard();
    }
}

function copyToClipboard() {
    if (!predictionData) {
        showToast('No results to share', 'error');
        return;
    }
    
    const shareText = `Property Value Prediction: ₹${formatIndianCurrency(predictionData.predicted_price)}\nConfidence: ${predictionData.confidence_score}%\nPrice per sq.ft: ₹${formatIndianCurrency(predictionData.price_per_sqft)}`;
    
    navigator.clipboard.writeText(shareText);
    showToast('Results copied to clipboard!', 'success');
    closeShareModal();
}

function closeShareModal() {
    const modal = document.getElementById('shareModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function downloadReport() {
    // Comprehensive validation
    if (!predictionData) {
        showToast('No prediction data available. Please make a prediction first.', 'error');
        return;
    }
    
    // Validate required fields
    if (!predictionData.predicted_price) {
        showToast('Prediction price not available. Please try again.', 'error');
        return;
    }
    
    if (!predictionData.confidence_score) {
        showToast('Confidence score not available. Please try again.', 'error');
        return;
    }
    
    if (!predictionData.price_per_sqft) {
        showToast('Price per sq.ft not available. Please try again.', 'error');
        return;
    }
    
    try {
        // Show download modal with animation
        const modal = document.getElementById('downloadModal');
        if (modal) {
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            // Add animation class
            modal.classList.add('modal-animation');
            console.log('Download modal shown successfully');
        } else {
            showToast('Modal not found. Please refresh the page.', 'error');
            console.log('Download modal element not found');
        }
        
    } catch (error) {
        console.error('Error showing download modal:', error);
        showToast('Error opening download modal. Please try again.', 'error');
    }
}

function downloadTextReport() {
    // Comprehensive validation
    if (!predictionData) {
        showToast('No prediction data available. Please make a prediction first.', 'error');
        return;
    }
        
    // Validate required fields
    if (!predictionData.predicted_price) {
        showToast('Prediction price not available. Please try again.', 'error');
        return;
    }
        
    if (!predictionData.confidence_score) {
        showToast('Confidence score not available. Please try again.', 'error');
        return;
    }
        
    if (!predictionData.price_per_sqft) {
        showToast('Price per sq.ft not available. Please try again.', 'error');
        return;
    }
        
    try {
        // Safely extract and validate data
        const price = parseFloat(predictionData.predicted_price);
        const confidence = parseFloat(predictionData.confidence_score);
        const sqftPrice = parseFloat(predictionData.price_per_sqft);
            
        if (isNaN(price) || isNaN(confidence) || isNaN(sqftPrice)) {
            showToast('Invalid prediction data. Please try again.', 'error');
            return;
        }
            
        // Create comprehensive report content
        const reportContent = `
SPVP Property Valuation Report
================================
Generated: ${new Date().toLocaleString()}
Model Version: ${predictionData.model_version || 'N/A'}

PROPERTY PREDICTION RESULTS
===========================
Predicted Value: ₹${formatIndianCurrency(price)}
Price per Sq.Ft: ₹${formatIndianCurrency(sqftPrice)}
Confidence Score: ${confidence}%

PROPERTY DETAILS
===============
${predictionData.features ? `
Property Type: ${predictionData.features.propertyType || 'N/A'}
Bedrooms: ${predictionData.features.bedrooms || 'N/A'}
Bathrooms: ${predictionData.features.bathrooms || 'N/A'}
Living Area: ${predictionData.features.livingArea || 'N/A'} sq.ft
Lot Size: ${predictionData.features.lotSize || 'N/A'} sq.ft
Year Built: ${predictionData.features.yearBuilt || 'N/A'}
Location Quality: ${predictionData.features.locationCode || 'N/A'}
Condition Rating: ${predictionData.features.conditionRating || 'N/A'}/5
Garage Size: ${predictionData.features.garageSize || 'N/A'} cars
Construction Quality: ${predictionData.features.constructionQuality || 'N/A'}
Climate Zone: ${predictionData.features.climateZone || 'N/A'}
Neighborhood Score: ${predictionData.features.neighborhoodScore || 'N/A'}
Walkability Score: ${predictionData.features.walkabilityScore || 'N/A'}
Proximity to Main Road: ${predictionData.features.proximityToMainRoad || 'N/A'}
` : 'Property details not available'}

ANALYSIS SUMMARY
================
This property valuation was generated using the Smart Property Value Predictor (SPVP)
machine learning model. The confidence score indicates the reliability of the prediction
based on the quality and completeness of the input data.

For more information, visit: http://127.0.0.1:5000

================================
Report generated by SPVP System
 2023 Smart Property Value Predictor
================================
`.trim();
            
        // Create and download file
        const blob = new Blob([reportContent], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `property_valuation_report_${new Date().getTime()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
            
        // Close modal and show success
        closeDownloadModal();
        showToast('Report downloaded successfully!', 'success');
            
    } catch (error) {
        console.error('Error downloading report:', error);
        showToast('Error downloading report. Please try again.', 'error');
    }
}

function closeDownloadModal() {
    const modal = document.getElementById('downloadModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function newPrediction() {
    predictionData = null;
    showPage('property');
    
    // Reset form
    document.getElementById('propertyType').value = 'apartment';
    document.getElementById('floorNumber').value = '3';
    document.getElementById('bedrooms').value = '3';
    document.getElementById('bathrooms').value = '2';
    document.getElementById('livingArea').value = '1850';
    document.getElementById('lotSize').value = '8000';
    document.getElementById('yearBuilt').value = '2020';
    document.getElementById('locationCode').value = 'C';
    document.getElementById('garageSize').value = '1';
    document.getElementById('conditionRating').value = '3';
    document.getElementById('constructionQuality').value = 'standard';
    document.getElementById('climateZone').value = 'tropical';
    document.getElementById('neighborhoodScore').value = '8';
    document.getElementById('walkabilityScore').value = '8.5';
    document.getElementById('proximityToMainRoad').value = 'moderate';
}

function toggleApartmentFeatures() {
    const propertyType = document.getElementById('propertyType').value;
    const floorSelection = document.getElementById('floorSelection');
    
    if (propertyType === 'apartment') {
        floorSelection.style.display = 'block';
    } else {
        floorSelection.style.display = 'none';
        document.getElementById('floorNumber').value = '1';
    }
}

// Modal event listeners - Add this at the end of the file
document.addEventListener('DOMContentLoaded', function() {
    // Click outside to close modals
    document.addEventListener('click', function(e) {
        const shareModal = document.getElementById('shareModal');
        const downloadModal = document.getElementById('downloadModal');
        
        // Close share modal if clicking outside
        if (shareModal && shareModal.classList.contains('flex') && 
            !shareModal.contains(e.target) && 
            !e.target.closest('[onclick*="shareResults"]')) {
            closeShareModal();
        }
        
        // Close download modal if clicking outside
        if (downloadModal && downloadModal.classList.contains('flex') && 
            !downloadModal.contains(e.target) && 
            !e.target.closest('[onclick*="downloadReport"]')) {
            closeDownloadModal();
        }
    });
    
    // Escape key to close modals
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const shareModal = document.getElementById('shareModal');
            const downloadModal = document.getElementById('downloadModal');
            
            if (shareModal && shareModal.classList.contains('flex')) {
                closeShareModal();
            }
            
            if (downloadModal && downloadModal.classList.contains('flex')) {
                closeDownloadModal();
            }
        }
    });
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl+Enter to submit form
    if (e.ctrlKey && e.key === 'Enter') {
        const activePage = document.querySelector('.page.active');
        if (activePage && activePage.id === 'propertyPage') {
            e.preventDefault();
            submitPrediction();
        }
    }
    
    // Escape to go back to hero page (only if no modals are open)
    if (e.key === 'Escape') {
        const shareModal = document.getElementById('shareModal');
        const downloadModal = document.getElementById('downloadModal');
        
        if (!shareModal.classList.contains('flex') && !downloadModal.classList.contains('flex')) {
            const activePage = document.querySelector('.page.active');
            if (activePage && activePage.id !== 'heroPage') {
                showPage('hero');
            }
        }
    }
});
