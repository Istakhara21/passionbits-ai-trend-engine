import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    
    // 1. REAL SCRAPE: Search YouTube for recent "UGC business" Shorts
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&q=UGC%20business%20product&maxResults=25&key=${apiKey}`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();
    
    const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');
    const channelIds = searchData.items.map((item: any) => item.snippet.channelId).join(',');
    
    // 2. GET REAL METRICS: Fetch View Counts and Subscriber Counts
    const videoStatsUrl = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${videoIds}&key=${apiKey}`;
    const channelStatsUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${channelIds}&key=${apiKey}`;
    
    const [videoRes, channelRes] = await Promise.all([fetch(videoStatsUrl), fetch(channelStatsUrl)]);
    const videoData = await videoRes.json();
    const channelData = await channelRes.json();
    
    // 3. THE MATH FILTER (Views > 100 * Subs)
    const winners = [];
    
    for (let i = 0; i < videoData.items.length; i++) {
      const views = parseInt(videoData.items[i].statistics.viewCount || '0');
      const subs = parseInt(channelData.items[i]?.statistics.subscriberCount || '0');
      const videoId = videoData.items[i].id;
      
      if (subs > 0 && (views / subs) > 100) {
        winners.push({
          id: videoId,
          title: searchData.items[i].snippet.title,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          views: views,
          subs: subs,
          ratio: Math.round(views / subs)
        });
      }
    }

    // Limit to top 5 winners for the blog
    const topTrends = winners.slice(0, 5);
    
    if (topTrends.length === 0) {
      return NextResponse.json({ error: "No trends found today with >100 ratio." }, { status: 404 });
    }

    // 4. AI ANALYSIS (Pollinations.ai - Free)
    const trendDataString = topTrends.map((v, i) => 
      `Trend ${i+1}: Title: ${v.title} | Ratio: ${v.ratio}`
    ).join('\n');

    const prompt = `You are a UGC trend analyst. Here are real trending YouTube Shorts with a Views-to-Subscriber ratio > 100:
    ${trendDataString}
    
    Write a short, engaging blog post for D2C brands analyzing these trends. 
    Return ONLY valid JSON in this exact format:
    {
      "blog_title": "Catchy blog title",
      "intro": "1 sentence intro about why these trends are working for D2C",
      "analyses": [
        "Analysis for trend 1...",
        "Analysis for trend 2...",
        "Analysis for trend 3..."
      ]
    }`;

    const aiRes = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`);
    const aiText = await aiRes.text();
    
    const cleanJson = aiText.replace(/```json/g, '').replace(/```/g, '');
    const blogPost = JSON.parse(cleanJson);

    // 5. MERGE AI TEXT WITH REAL VIDEO DATA
    const finalBlog = {
      title: blogPost.blog_title,
      intro: blogPost.intro,
      trends: topTrends.map((trend, i) => ({
        ...trend,
        analysis: blogPost.analyses[i] || "Analysis unavailable."
      }))
    };

    return NextResponse.json(finalBlog);

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to generate trends" }, { status: 500 });
  }
}