import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PropertyForm = ({ user }) => {
  const [formData, setFormData] = useState({
    propertyType: 'apartment',
    floorNumber: '3',
    bedrooms: '3',
    bathrooms: '2',
    livingArea: '1850',
    lotSize: '8000',
    yearBuilt: '2020',
    locationCode: 'C',
    garageSize: '1',
    conditionRating: '3',
    constructionQuality: 'standard',
    climateZone: 'tropical',
    neighborhoodScore: '8',
    walkabilityScore: '8.5',
    proximityToMainRoad: 'moderate'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/api/predict', { features: formData }, { withCredentials: true });
      navigate('/results', { state: { prediction: response.data.prediction } });
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8 pt-8">
          <div className="text-white">
            <h1 className="text-2xl font-bold">
              <i className="fas fa-home mr-2"></i>
              SPVP Property Predictor
            </h1>
          </div>
          <div className="text-white">
            <span className="mr-4">
              <i className="fas fa-user mr-2"></i>
              {user.username}
            </span>
            <a href="/logout" className="text-white hover:text-red-200">
              <i className="fas fa-sign-out-alt mr-2"></i>
              Logout
            </a>
          </div>
        </div>

        {/* Form */}
        <div className="glass-card p-8 page-transition">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-800 mb-4">
              <i className="fas fa-home mr-3"></i>
              Property Details
            </h2>
            <p className="text-gray-600">Tell us about your property</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg">
              <i className="fas fa-exclamation-triangle mr-2"></i>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-8">
            {/* Left Column */}
            <div className="space-y-6">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-building mr-2"></i>
                  Property Type
                </label>
                <select name="propertyType" value={formData.propertyType} onChange={handleChange} className="input-field">
                  <option value="apartment">🏢 Apartment</option>
                  <option value="villa">🏡 Villa</option>
                  <option value="independent">🏠 Independent House</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-bed mr-2"></i>
                  Bedrooms
                </label>
                <input type="number" name="bedrooms" value={formData.bedrooms} onChange={handleChange} className="input-field" min="1" max="10" />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-bath mr-2"></i>
                  Bathrooms
                </label>
                <input type="number" name="bathrooms" value={formData.bathrooms} onChange={handleChange} className="input-field" min="1" max="10" />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-ruler-combined mr-2"></i>
                  Living Area (sq.ft)
                </label>
                <input type="number" name="livingArea" value={formData.livingArea} onChange={handleChange} className="input-field" min="500" max="10000" step="50" />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-tree mr-2"></i>
                  Lot Size (sq.ft)
                </label>
                <input type="number" name="lotSize" value={formData.lotSize} onChange={handleChange} className="input-field" min="1000" max="50000" step="100" />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-calendar mr-2"></i>
                  Year Built
                </label>
                <input type="number" name="yearBuilt" value={formData.yearBuilt} onChange={handleChange} className="input-field" min="1950" max="2024" />
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-map-marker-alt mr-2"></i>
                  Location Quality
                </label>
                <select name="locationCode" value={formData.locationCode} onChange={handleChange} className="input-field">
                  <option value="A">🌟 A - Prime Location</option>
                  <option value="B">👍 B - Good Location</option>
                  <option value="C">👌 C - Average Location</option>
                  <option value="D">🏗️ D - Developing Location</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-star mr-2"></i>
                  Condition Rating
                </label>
                <select name="conditionRating" value={formData.conditionRating} onChange={handleChange} className="input-field">
                  <option value="1">❌ 1 - Poor</option>
                  <option value="2">👎 2 - Fair</option>
                  <option value="3">👍 3 - Good</option>
                  <option value="4">🤩 4 - Very Good</option>
                  <option value="5">🌟 5 - Excellent</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-hammer mr-2"></i>
                  Construction Quality
                </label>
                <select name="constructionQuality" value={formData.constructionQuality} onChange={handleChange} className="input-field">
                  <option value="basic">🧱 Basic</option>
                  <option value="standard">🏗️ Standard</option>
                  <option value="good">🏠 Good</option>
                  <option value="premium">🏰 Premium</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-users mr-2"></i>
                  Neighborhood Score
                </label>
                <input type="number" name="neighborhoodScore" value={formData.neighborhoodScore} onChange={handleChange} className="input-field" min="1" max="10" step="0.1" />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-walking mr-2"></i>
                  Walkability Score
                </label>
                <input type="number" name="walkabilityScore" value={formData.walkabilityScore} onChange={handleChange} className="input-field" min="1" max="10" step="0.1" />
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  <i className="fas fa-car mr-2"></i>
                  Garage Size
                </label>
                <select name="garageSize" value={formData.garageSize} onChange={handleChange} className="input-field">
                  <option value="0">🚫 No Garage</option>
                  <option value="1">🚗 1 Car</option>
                  <option value="2">🚗🚗 2 Cars</option>
                  <option value="3">🚗🚗🚗 3 Cars</option>
                </select>
              </div>
            </div>
          </form>

          <div className="text-center mt-8">
            <button type="submit" disabled={loading} className="btn-glow text-lg px-12 py-4">
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-3"></i>
                  Analyzing Property...
                </>
              ) : (
                <>
                  <i className="fas fa-calculator mr-3"></i>
                  Predict Property Value
                  <i className="fas fa-arrow-right ml-3"></i>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyForm;
