'use client';
import { useState } from 'react';

export default function Home() {
  const [blog, setBlog] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [error, setError] = useState('');

  const runEngine = async () => {
    setIsLoading(true);
    setBlog(null);
    setIsPublished(false);
    setError('');
    
    try {
      const res = await fetch('/api/trend-engine');
      const data = await res.json();
      if (res.ok) {
        setBlog(data);
      } else {
        setError(data.error || 'Failed to fetch trends.');
      }
    } catch (err) {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 flex flex-col items-center">
      <h1 className="text-3xl font-bold text-purple-700 mb-8">PassionBits Live Trend Engine</h1>
      
      <button 
        onClick={runEngine} 
        disabled={isLoading}
        className="bg-purple-600 text-white font-bold py-3 px-8 rounded-lg mb-12 hover:bg-purple-700 disabled:bg-gray-400 transition-colors"
      >
        {isLoading ? 'Scraping YouTube & Running AI Filter...' : 'Run Daily Live Scrape'}
      </button>

      {error && <p className="text-red-500 font-medium mb-8">{error}</p>}

      {blog && (
        <div className="w-full max-w-3xl bg-white p-8 rounded-xl shadow-lg border border-gray-100">
          <h2 className="text-3xl font-bold text-gray-800 mb-4">{blog.title}</h2>
          <p className="text-gray-600 mb-8 text-lg italic">{blog.intro}</p>
          
          <div className="space-y-10">
            {blog.trends?.map((trend: any, idx: number) => (
              <div key={idx} className="border-t pt-6">
                <h3 className="text-xl font-bold text-gray-800 mb-2">{trend.title}</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Views: {trend.views.toLocaleString()} | Subs: {trend.subs.toLocaleString()} | Ratio: <span className="text-purple-600 font-bold">{trend.ratio}x</span>
                </p>
                
                {/* Clickable Thumbnail */}
                <a href={trend.url} target="_blank" rel="noopener noreferrer" className="block mb-4 group relative">
                  <img 
                    src={trend.thumbnail} 
                    alt={trend.title} 
                    className="w-full rounded-lg shadow-md group-hover:opacity-90 transition-opacity"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-black/60 text-white text-xs font-bold py-1 px-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                      Click to Watch on YouTube
                    </div>
                  </div>
                </a>
                
                <p className="text-gray-700 leading-relaxed">{trend.analysis}</p>
              </div>
            ))}
          </div>

          <button 
            onClick={() => setIsPublished(true)}
            className="w-full bg-green-600 text-white font-bold py-3 rounded mt-12 hover:bg-green-700"
          >
            {isPublished ? 'Published to Blog! ✅' : 'Approve & Publish to WordPress'}
          </button>
        </div>
      )}
    </div>
  );
}