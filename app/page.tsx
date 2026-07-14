'use client';
import { useState } from 'react';

export default function Home() {
  const [blog, setBlog] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [liveUrl, setLiveUrl] = useState('');
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('UGC business product');
  const [minRatio, setMinRatio] = useState(100);

  const runEngine = async () => {
    setIsLoading(true);
    setBlog(null);
    setIsPublished(false);
    setLiveUrl('');
    setError('');
    
    try {
      const res = await fetch('/api/trend-engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ searchQuery, minRatio })
      });
      const data = await res.json();
      if (res.ok) setBlog(data);
      else setError(data.error || 'Failed to fetch trends.');
    } catch (err) {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    setLiveUrl('');
    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blog)
      });
      const data = await res.json();
      if (data.success) {
        setLiveUrl(data.url);
        setIsPublished(true);
      } else {
        setError('Failed to publish to GitHub.');
      }
    } catch (err) {
      setError('Network error during publishing.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="min-h-screen bg-white p-8 flex flex-col items-center">
      <h1 className="text-2xl font-bold text-purple-700 mb-8">PassionBits Automated Trend Engine</h1>
      
      <div className="w-full max-w-3xl bg-gray-50 p-6 rounded-xl shadow-sm border border-gray-200 mb-12 grid grid-cols-3 gap-4 items-end">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1 uppercase">Scrape Niche</label>
          <input 
            type="text" 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border p-2 rounded focus:ring-2 focus:ring-purple-600 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1 uppercase">Min. Ratio</label>
          <input 
            type="number" 
            value={minRatio} 
            onChange={(e) => setMinRatio(Number(e.target.value))}
            className="w-full border p-2 rounded focus:ring-2 focus:ring-purple-600 focus:outline-none"
          />
        </div>
      </div>

      <button 
        onClick={runEngine} 
        disabled={isLoading}
        className="bg-black text-white font-semibold py-3 px-8 rounded-lg mb-16 hover:bg-gray-800 disabled:bg-gray-400 transition-colors"
      >
        {isLoading ? `Analyzing Trends for "${searchQuery}"...` : 'Run Live Scrape & Generate Blog'}
      </button>

      {error && <p className="text-red-500 font-medium mb-8">{error}</p>}

      {blog && (
        <article className="w-full max-w-3xl">
          <h1 className="text-4xl font-bold text-gray-900 mb-4 leading-tight">{blog.blog_title}</h1>
          <p className="text-sm text-gray-500 mb-12 border-b pb-4">By {blog.author} / {blog.date}</p>
          
          <p className="text-lg text-gray-700 mb-12 leading-relaxed font-light">{blog.intro}</p>
          
          <div className="space-y-16">
            {blog.trends?.map((trend: any, idx: number) => (
              <div key={idx}>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Trend {idx + 1}: {trend.name}</h2>
                
                <p className="text-xs text-gray-500 mb-6 font-medium uppercase tracking-wide">
                  Views: {trend.views.toLocaleString()} | Subs: {trend.subs.toLocaleString()} | Ratio: <span className="text-purple-600">{trend.ratio}x</span>
                </p>
                
                <p className="text-gray-700 mb-6 leading-relaxed">{trend.description}</p>
                
                <a href={trend.url} target="_blank" rel="noopener noreferrer" className="block mb-6 group relative">
                  <img 
                    src={trend.thumbnail} 
                    alt={trend.name} 
                    className="w-full rounded-lg shadow-md group-hover:opacity-90 transition-opacity"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-black/60 text-white text-xs font-bold py-1 px-3 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                      Watch Original Video
                    </div>
                  </div>
                </a>

                <p className="text-gray-700 mb-4 leading-relaxed">
                  <span className="font-bold text-gray-900">How to hop on it: </span> 
                  {trend.how_to_hop_on}
                </p>
                <p className="text-gray-700 mb-4 leading-relaxed">
                  <span className="font-bold text-gray-900">Best for: </span> 
                  {trend.best_for}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-16 pt-8 border-t">
            <p className="text-lg text-gray-700 italic leading-relaxed">{blog.conclusion}</p>
          </div>

          <div className="mt-12 mb-20">
            <button 
              onClick={handlePublish} 
              disabled={publishing || isPublished}
              className={`w-full text-white font-semibold py-3 rounded transition-colors ${
                isPublished ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 disabled:bg-gray-400'
              }`}
            >
              {publishing ? 'Pushing to GitHub & Deploying...' : isPublished ? 'Published Successfully' : 'Approve & Publish Live'}
            </button>

            {liveUrl && (
              <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline mt-4 block text-center font-medium">
                View Live Blog Post on GitHub (Deployment may take 60s)
              </a>
            )}
          </div>
        </article>
      )}
    </div>
  );
}