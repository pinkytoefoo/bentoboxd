import React from 'react';
import MangaCard from './MangaCard'; // Assuming MangaCard is used elsewhere

const MangaDetailPage = ({ manga }) => {
  return (
    <div className="container mx-auto p-6 lg:p-12 bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Left Column: Large Manga Cover Art */}
        <div className="lg:sticky lg:top-10">
          <div className="relative mb-6 shadow-2xl">
            <img 
              src={manga.coverArtUrl || 'placeholder-large-cover.jpg'} 
              alt={`${manga.title} cover art`} 
              className="w-full h-auto object-cover"
            />
          </div>
        </div>

        {/* Right Column (Information Flow) */}
        <div>
          {/* 1. Title & Subtitle */}
          <header className="mb-6 border-b pb-4 border-gray-100">
            <h1 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-1">{manga.title}</h1>
            <p className="text-xl text-gray-600 font-medium">{manga.subtitle}</p>
          </header>

          {/* 2. Primary CTA */}
          <div className="mb-8">
            <button className="w-full py-3 text-lg font-bold text-white bg-black hover:bg-gray-800 transition-colors duration-200 rounded-lg shadow-md">
              Read Chapter 1
            </button>
          </div>

          {/* 3. Quick Facts (Secondary metadata) */}
          <div className="flex flex-wrap gap-x-4 gap-y-3 mb-8 text-sm border-b pb-6 border-gray-100">
            <span className="bg-gray-100 px-3 py-1 rounded-md text-gray-700 font-medium">Genre: Action, Fantasy</span>
            <span className="bg-gray-100 px-3 py-1 rounded-md text-gray-700 font-medium">Format: Manhwa</span>
            <span className="bg-gray-100 px-3 py-1 rounded-md text-gray-700 font-medium">Status: Ongoing</span>
            <span className="bg-gray-100 px-3 py-1 rounded-md text-gray-700 font-medium">Est. Start: 2022-01-15</span>
          </div>

          {/* 4. Rating Widget */}
          <div className="mb-10 border-b pb-6 border-gray-100">
            <h3 className="text-xl font-bold mb-3 text-gray-800">Rating</h3>
                      {/* 4. Rating Widget (Uses dedicated component for polish and interaction) */}
          <div className="mb-10 border-b pb-6 border-gray-100">
            <h3 className="text-xl font-bold mb-3 text-gray-800">Rating</h3>
            {/* Component integration */}
            <div className="p-0">
              <RatingWidget initialRating={4.5} totalVotes={1240} />
            </div>
          </div>
          </div>

          {/* 5. Synopsis */}
          <h3 className="text-2xl font-bold mb-4 text-gray-800">Synopsis</h3>
          <div className="text-base leading-relaxed text-gray-700">
            <p className="mb-4">
              The world was shrouded in perpetual twilight, and the greatest source of light was the story itself. Kai, a low-ranking scribe, discovered an ancient grimoire that contained not just tales, but the raw, unwritten essence of forgotten magic. Now, hunted by the Obsidian Order and drawn into the orbit of a mysterious, powerful sorcerer, Kai must navigate a world where the line between narrative and reality has completely dissolved. His greatest challenge will be deciding if the story is worth saving.
            </p>
            <p>
              This epic journey explores themes of authorship, destiny, and the dangerous power of belief.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MangaDetailPage;