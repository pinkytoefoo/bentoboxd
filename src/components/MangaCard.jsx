import React from 'react';

const MangaCard = ({ manga }) => {
  return (
    <div className="w-[160px] flex flex-col gap-2 overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 bg-white/95">
      {/* Visual Anchor: Manga cover art (2:3 aspect ratio) */}
      <div className="relative overflow-hidden">
        <img 
          src={manga.coverArtUrl || 'placeholder-cover.jpg'} 
          alt={`${manga.title} cover art`} 
          className="w-full object-cover aspect-[2/3] transition-transform duration-300 hover:scale-[1.02]"
          style={{ aspectRatio: '2 / 3' }}
        />
      </div>
      
      {/* Metadata Zone: Format, Status, Start Date */}
      <div className="p-3 bg-gray-50/80 border-t border-gray-200">
        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">{manga.format}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
          <span className="text-gray-700 font-medium">{manga.status}</span>
          <span className="text-gray-500">|</span>
          <span className="text-gray-500">{manga.startDate}</span>
        </div>
        <p className="mt-1 text-sm font-medium text-gray-800 truncate">{manga.title}</p>
      </div>
    </div>
  );
};

export default MangaCard;