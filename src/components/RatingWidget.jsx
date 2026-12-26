import React, { useState, useCallback } from 'react';
import { useAnimation, animate } from 'framer-motion'; // Assuming framer-motion for animation

const RatingWidget = ({ initialRating = 0, totalVotes = 1240 }) => {
  const [selectedRating, setSelectedRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const componentRef = React.useRef(null);

  // --- Visual Star Component ---
  const Star = ({ filled, onClick }) => {
    return (
      <span 
        className={`cursor-pointer text-4xl transition-transform duration-100 ${onClick ? 'hover:scale-105' : ''}`}
        onClick={onClick}
        style={{ color: filled ? '#000' : '#ccc' }}
      >
        ★
      </span>
    );
  };

  // --- Interaction Logic ---
  const handleStarClick = useCallback((index) => {
    if (isSubmitting) return;
    setSelectedRating(index + 1);
  }, [isSubmitting]);

  const handleSubmit = async () => {
    if (selectedRating === 0 || isSubmitting) return;
    
    setIsSubmitting(true);
    setIsSubmitted(true);

    // Simulate API call/submission logic
    await new Promise(resolve => setTimeout(resolve, 800)); 

    // 1. Trigger the contained visual confirmation animation
    if (componentRef.current) {
        // Re-animate the whole widget area for confirmation
        animate(componentRef.current, { scale: 1.05, opacity: 1 }, { duration: 0.2 });
        setTimeout(() => {
            animate(componentRef.current, { scale: 1, opacity: 1 }, { duration: 0.3 });
        }, 200);
    }
    
    // Reset state after confirmation animation
    setTimeout(() => {
        setIsSubmitting(false);
        setSelectedRating(0);
        setIsSubmitted(false);
        // Optionally, update the display rating here
    }, 2000);
  };

  // --- Render ---
  return (
    <div ref={componentRef} className="flex flex-col gap-4">
      {/* Display Rating */}
      <div className="flex items-center gap-4">
        {/* Visual Representation (Example: 4.5/5) */}
        <div className="flex text-3xl">
            {/* Logic to render 4.5 stars */}
            <span className="text-black">★</span><span className="text-black">★</span><span className="text-black">★</span><span className="text-black">★</span><span className="text-gray-300">★</span>
        </div>
        <span className="text-2xl font-extrabold text-gray-900">4.5</span>
        <span className="text-lg text-gray-600">({totalVotes.toLocaleString()} ratings)</span>
      </div>

      {/* User Submission (Interaction) */}
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-sm font-semibold mb-3 text-gray-700">Rate this Manga</p>
        
        {/* Clickable Stars */}
        <div className="flex gap-1 mb-6">
            {[5, 4, 3, 2, 1].map((starValue) => (
                <Star 
                    key={starValue} 
                    filled={starValue <= selectedRating} 
                    onClick={() => handleStarClick(starValue - 1)}
                />
            ))}
        </div>
        
        {/* Submission Button */}
        <button 
            onClick={handleSubmit} 
            disabled={selectedRating === 0 || isSubmitting}
            className={`w-full py-2 text-center font-bold rounded-md transition-all duration-200 ${
                selectedRating > 0 && !isSubmitting 
                ? 'bg-black hover:bg-gray-800 text-white' 
                : 'bg-gray-200 text-gray-500 cursor-not-allowed'
            }`}
        >
            {isSubmitting ? 'Submitting...' : `Submit Rating (${selectedRating}/5)`}
        </button>
      </div>
    </div>
  );
};

export default RatingWidget;